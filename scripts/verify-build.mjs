import { access, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readJson } from './lib/file-system.mjs';
import { readSiteConfiguration, sitePath } from './lib/paths.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function requireFile(file) {
  try {
    await access(file);
  } catch {
    throw new Error(`Build output is missing: ${file}`);
  }
}

export async function verifyBuild({ dist, catalogue, configuration, redirects = {} }) {
  const expected = [
    'index.html',
    '404.html',
    'robots.txt',
    'sitemap.xml',
    'assets/data/emojis.json',
    ...catalogue.emojis.map((emoji) => `${emoji.slug}/index.html`),
    ...Object.keys(redirects).map((slug) => `${slug}/index.html`),
  ];
  await Promise.all(expected.map((file) => requireFile(path.join(dist, file))));

  const index = await readFile(path.join(dist, 'index.html'), 'utf8');
  if (index.includes('{{')) throw new Error('Unresolved placeholder in generated homepage');
  if (!index.includes(`content="${configuration.basePath}"`)) {
    throw new Error('Homepage base-path metadata is incorrect');
  }

  const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
  for (const emoji of catalogue.emojis) {
    const detail = await readFile(path.join(dist, emoji.slug, 'index.html'), 'utf8');
    if (!detail.includes(emoji.emoji) || !detail.includes(emoji.name)) {
      throw new Error(`Generated detail page is incomplete: ${emoji.slug}`);
    }
    const url = new URL(`${emoji.slug}/`, configuration.siteUrl).href;
    if (!sitemap.includes(url) || !detail.includes(url)) {
      throw new Error(`Canonical URL is missing for ${emoji.slug}`);
    }
  }

  const topLevel = await readdir(dist);
  if (topLevel.includes('404.template.html') || topLevel.includes('robots.template.txt')) {
    throw new Error('Source templates leaked into build output');
  }
  return true;
}

async function main() {
  const [catalogue, redirects] = await Promise.all([
    readJson(path.join(ROOT, 'dist', 'assets', 'data', 'emojis.json')),
    readJson(path.join(ROOT, 'data', 'redirects.json')),
  ]);
  const configuration = readSiteConfiguration();
  await verifyBuild({ dist: path.join(ROOT, 'dist'), catalogue, configuration, redirects });
  console.log(
    `Verified ${catalogue.emojis.length} generated routes at ${sitePath(configuration.basePath)}`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
