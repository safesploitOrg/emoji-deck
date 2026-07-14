import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyOverrides, validateCatalogue, validateRedirects } from './lib/catalogue.mjs';
import { copyDirectory, emptyDirectory, readJson, writeText } from './lib/file-system.mjs';
import { escapeHtml, renderTemplate } from './lib/html.mjs';
import { assertSafeOutputPath, readSiteConfiguration, sitePath } from './lib/paths.mjs';
import { verifyBuild } from './verify-build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');

function canonicalUrl(siteUrl, relative = '') {
  return new URL(String(relative).replace(/^\//, ''), siteUrl).href;
}

function categoryLabel(categories, id) {
  return categories.find((category) => category.id === id)?.label || id;
}

function keywordList(emoji) {
  return [...new Set([...emoji.keywords, ...emoji.aliases])]
    .map((keyword) => `<li>${escapeHtml(keyword)}</li>`)
    .join('');
}

function relatedVariants(catalogue, emoji, basePath) {
  const familyId = emoji.variantOf || emoji.id;
  const members = catalogue.emojis.filter(
    (candidate) => candidate.id !== emoji.id && (candidate.variantOf || candidate.id) === familyId,
  );
  if (!members.length) return '';
  return `<section aria-labelledby="variants-heading">
    <h2 id="variants-heading">Related variants</h2>
    <ul class="variant-list">${members
      .map(
        (member) =>
          `<li><a href="${escapeHtml(sitePath(basePath, member.slug))}"><span aria-hidden="true">${escapeHtml(member.emoji)}</span> ${escapeHtml(member.name)}</a></li>`,
      )
      .join('')}</ul>
  </section>`;
}

async function replacePublicPlaceholders(configuration) {
  const indexFile = path.join(DIST, 'index.html');
  const source = await readFile(indexFile, 'utf8');
  await writeText(
    indexFile,
    renderTemplate(source, {
      BASE_PATH: escapeHtml(configuration.basePath),
      SITE_URL: escapeHtml(configuration.siteUrl),
    }),
  );
}

async function generateDetails(catalogue, template, configuration) {
  for (const emoji of catalogue.emojis) {
    const detail = renderTemplate(template, {
      ASSET_PREFIX: escapeHtml(`${configuration.basePath}assets/`),
      BASE_PATH: escapeHtml(configuration.basePath),
      CANONICAL_URL: escapeHtml(canonicalUrl(configuration.siteUrl, `${emoji.slug}/`)),
      CATEGORY: escapeHtml(categoryLabel(catalogue.categories, emoji.category)),
      CODEPOINTS: escapeHtml(emoji.codepoints.join(' ')),
      DESCRIPTION: escapeHtml(
        `Copy the ${emoji.name.toLocaleLowerCase('en')} emoji ${emoji.emoji} and view its Unicode code point, category, and keywords.`,
      ),
      EMOJI: escapeHtml(emoji.emoji),
      KEYWORDS: keywordList(emoji),
      NAME: escapeHtml(emoji.name),
      RELATED_VARIANTS: relatedVariants(catalogue, emoji, configuration.basePath),
      SUBGROUP: escapeHtml(emoji.subgroup.replaceAll('-', ' ')),
    });
    const directory = assertSafeOutputPath(DIST, emoji.slug);
    await mkdir(directory, { recursive: true });
    await writeText(path.join(directory, 'index.html'), detail);
  }
}

async function generateRedirects(redirects, template, configuration) {
  for (const [source, target] of Object.entries(redirects)) {
    const targetPath = sitePath(configuration.basePath, target);
    const html = renderTemplate(template, {
      BASE_PATH: escapeHtml(configuration.basePath),
      CANONICAL_URL: escapeHtml(canonicalUrl(configuration.siteUrl, `${target}/`)),
      TARGET_PATH: escapeHtml(targetPath),
    });
    await writeText(assertSafeOutputPath(DIST, source, 'index.html'), html);
  }
}

async function generateSiteFiles(catalogue, configuration) {
  const urls = [
    configuration.siteUrl,
    ...catalogue.emojis.map((emoji) => canonicalUrl(configuration.siteUrl, `${emoji.slug}/`)),
  ];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((url) => `  <url><loc>${escapeHtml(url)}</loc></url>`)
    .join('\n')}\n</urlset>\n`;
  await writeText(path.join(DIST, 'sitemap.xml'), sitemap);

  const robotsTemplate = await readFile(path.join(ROOT, 'public', 'robots.template.txt'), 'utf8');
  await writeText(
    path.join(DIST, 'robots.txt'),
    renderTemplate(robotsTemplate, {
      SITEMAP_URL: canonicalUrl(configuration.siteUrl, 'sitemap.xml'),
    }),
  );
  const notFoundTemplate = await readFile(path.join(ROOT, 'public', '404.template.html'), 'utf8');
  await writeText(
    path.join(DIST, '404.html'),
    renderTemplate(notFoundTemplate, {
      ASSET_PREFIX: escapeHtml(`${configuration.basePath}assets/`),
      BASE_PATH: escapeHtml(configuration.basePath),
    }),
  );
  await writeText(
    path.join(DIST, 'assets', 'data', 'build-info.json'),
    `${JSON.stringify({ schemaVersion: catalogue.schemaVersion, unicodeVersion: catalogue.unicodeVersion })}\n`,
  );
}

export async function build({ environment = process.env, outputDirectory = DIST } = {}) {
  const configuration = readSiteConfiguration(environment);
  const [rawCatalogue, overrides, redirects, reservedSlugs, detailTemplate, redirectTemplate] =
    await Promise.all([
      readJson(path.join(ROOT, 'data', 'emojis.json')),
      readJson(path.join(ROOT, 'data', 'overrides.json')),
      readJson(path.join(ROOT, 'data', 'redirects.json')),
      readJson(path.join(ROOT, 'data', 'reserved-slugs.json')),
      readFile(path.join(ROOT, 'templates', 'emoji-detail.html'), 'utf8'),
      readFile(path.join(ROOT, 'templates', 'redirect.html'), 'utf8'),
    ]);

  const catalogue = applyOverrides(validateCatalogue(rawCatalogue, reservedSlugs), overrides);
  validateCatalogue(catalogue, reservedSlugs);
  validateRedirects(redirects, catalogue, reservedSlugs);

  if (outputDirectory !== DIST) throw new Error('Custom output directories are not supported');
  await emptyDirectory(DIST);
  await copyDirectory(path.join(ROOT, 'public'), DIST);
  await Promise.all([
    import('node:fs/promises').then(({ rm }) => rm(path.join(DIST, '404.template.html'))),
    import('node:fs/promises').then(({ rm }) => rm(path.join(DIST, 'robots.template.txt'))),
  ]);
  await replacePublicPlaceholders(configuration);
  await writeText(
    path.join(DIST, 'assets', 'data', 'emojis.json'),
    `${JSON.stringify(catalogue)}\n`,
  );
  await generateDetails(catalogue, detailTemplate, configuration);
  await generateRedirects(redirects, redirectTemplate, configuration);
  await generateSiteFiles(catalogue, configuration);
  await verifyBuild({ dist: DIST, catalogue, configuration, redirects });
  return { catalogue, configuration, dist: DIST };
}

async function main() {
  if (process.argv.includes('--clean-only')) {
    await emptyDirectory(DIST);
    return;
  }
  const result = await build();
  console.log(
    `Built ${result.catalogue.emojis.length} emoji routes for ${result.configuration.siteUrl}`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
