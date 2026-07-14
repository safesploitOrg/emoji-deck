import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCatalogue } from './lib/catalogue.mjs';
import { readJson, writeText } from './lib/file-system.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GROUPS = new Map([
  ['Smileys & Emotion', ['smileys-emotion', 'Smileys & Emotion']],
  ['People & Body', ['people-body', 'People & Body']],
  ['Component', ['people-body', 'People & Body']],
  ['Animals & Nature', ['animals-nature', 'Animals & Nature']],
  ['Food & Drink', ['food-drink', 'Food & Drink']],
  ['Travel & Places', ['travel-places', 'Travel & Places']],
  ['Activities', ['activities', 'Activities']],
  ['Objects', ['objects', 'Objects']],
  ['Symbols', ['symbols', 'Symbols']],
  ['Flags', ['flags', 'Flags']],
]);

export function parseImportArguments(arguments_) {
  const options = Object.fromEntries(
    arguments_
      .filter((value) => value.startsWith('--') && value.includes('='))
      .map((value) => value.slice(2).split(/=(.*)/s, 2)),
  );
  const required = ['emoji-test', 'cldr-annotations', 'unicode-version', 'cldr-version'];
  const missing = required.filter((key) => !options[key]);
  if (missing.length) {
    throw new Error(
      `Controlled import requires ${missing.map((key) => `--${key}=<value>`).join(', ')}. Inputs must be reviewed local files; network fetching is intentionally separate.`,
    );
  }
  return options;
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

function slugify(value) {
  const slug = value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('en')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!slug) throw new Error(`Could not create a safe slug for “${value}”`);
  return slug;
}

function findAnnotationMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value);
  if (
    entries.some(
      ([key, annotation]) =>
        [...key].some((character) => character.codePointAt(0) > 0x7f) &&
        annotation &&
        typeof annotation === 'object' &&
        ('tts' in annotation || '_tts' in annotation || 'default' in annotation),
    )
  ) {
    return value;
  }
  for (const child of Object.values(value)) {
    const match = findAnnotationMap(child);
    if (match) return match;
  }
  return null;
}

export function parseCldrAnnotations(json) {
  const annotations = findAnnotationMap(json);
  if (!annotations) throw new Error('Could not find an emoji annotation map in the CLDR JSON');
  return new Map(
    Object.entries(annotations).map(([emoji, annotation]) => {
      const tts = annotation.tts ?? annotation._tts;
      const name = Array.isArray(tts) ? tts[0] : tts;
      const keywords = annotation.default ?? annotation._default ?? [];
      return [emoji, { name, keywords: Array.isArray(keywords) ? keywords : [keywords] }];
    }),
  );
}

export function parseEmojiTest(source) {
  const records = [];
  let group;
  let subgroup;
  for (const line of source.split(/\r?\n/)) {
    const groupMatch = line.match(/^# group: (.+)$/);
    if (groupMatch) {
      group = groupMatch[1];
      continue;
    }
    const subgroupMatch = line.match(/^# subgroup: (.+)$/);
    if (subgroupMatch) {
      subgroup = subgroupMatch[1];
      continue;
    }
    const match = line.match(
      /^([0-9A-F ]+)\s*;\s*fully-qualified\s*#\s*(\S+)\s+E([0-9.]+)\s+(.+)$/,
    );
    if (!match) continue;
    if (!GROUPS.has(group) || !subgroup) throw new Error(`Unsupported emoji-test group: ${group}`);
    const codepoints = match[1].trim().split(/\s+/);
    records.push({
      id: codepoints.map((codepoint) => codepoint.toLocaleLowerCase('en')).join('-'),
      emoji: match[2],
      fallbackName: match[4],
      unicodeVersion: match[3],
      category: GROUPS.get(group)[0],
      subgroup,
      codepoints: codepoints.map((codepoint) => `U+${codepoint.padStart(4, '0')}`),
    });
  }
  if (!records.length) throw new Error('No fully-qualified records found in emoji-test input');
  return records;
}

function assignVariantParents(emojis) {
  const ids = new Set(emojis.map((emoji) => emoji.id));
  const tonePattern = /(?:-)?1f3f[b-f]/g;
  return emojis.map((emoji) => {
    const base = emoji.id.replace(tonePattern, '').replace(/--+/g, '-').replace(/^-|-$/g, '');
    return { ...emoji, variantOf: base !== emoji.id && ids.has(base) ? base : null };
  });
}

export function createImportedCatalogue({
  emojiTest,
  cldr,
  existing,
  unicodeVersion,
  reservedSlugs,
}) {
  const annotations = parseCldrAnnotations(cldr);
  const existingById = new Map(existing.emojis.map((emoji) => [emoji.id, emoji]));
  const usedSlugs = new Set();
  const parsed = parseEmojiTest(emojiTest).map((record, sortOrder) => {
    const previous = existingById.get(record.id);
    const annotation = annotations.get(record.emoji);
    const name = annotation?.name || record.fallbackName;
    let slug = previous?.slug || slugify(name);
    if (usedSlugs.has(slug)) slug = `${slug}-${record.id}`;
    usedSlugs.add(slug);
    return {
      id: record.id,
      emoji: record.emoji,
      name,
      slug,
      category: record.category,
      subgroup: record.subgroup,
      keywords: [...new Set(annotation?.keywords || [])],
      aliases: previous?.aliases || [],
      codepoints: record.codepoints,
      unicodeVersion: record.unicodeVersion,
      sortOrder,
      variantOf: null,
    };
  });
  const categoryIds = [...new Set(parsed.map((emoji) => emoji.category))];
  const catalogue = {
    schemaVersion: 1,
    unicodeVersion,
    locale: 'en',
    categories: categoryIds.map((id, order) => ({
      id,
      label: [...GROUPS.values()].find(([candidate]) => candidate === id)[1],
      order,
    })),
    emojis: assignVariantParents(parsed),
  };
  return validateCatalogue(catalogue, reservedSlugs);
}

export async function importUnicode(options) {
  const [emojiTest, cldrText, existing, reservedSlugs] = await Promise.all([
    readFile(path.resolve(options['emoji-test']), 'utf8'),
    readFile(path.resolve(options['cldr-annotations']), 'utf8'),
    readJson(path.join(ROOT, 'data', 'emojis.json')),
    readJson(path.join(ROOT, 'data', 'reserved-slugs.json')),
  ]);
  const catalogue = createImportedCatalogue({
    emojiTest,
    cldr: JSON.parse(cldrText),
    existing,
    unicodeVersion: options['unicode-version'],
    reservedSlugs,
  });
  const lock = {
    unicodeEmojiVersion: options['unicode-version'],
    cldrVersion: options['cldr-version'],
    locale: 'en',
    sources: [
      {
        source: options['emoji-test-source'] || path.basename(options['emoji-test']),
        sha256: sha256(emojiTest),
      },
      {
        source: options['cldr-annotations-source'] || path.basename(options['cldr-annotations']),
        sha256: sha256(cldrText),
      },
    ],
    importerVersion: 1,
  };
  await Promise.all([
    writeText(path.join(ROOT, 'data', 'emojis.json'), `${JSON.stringify(catalogue, null, 2)}\n`),
    writeText(path.join(ROOT, 'data', 'sources.lock.json'), `${JSON.stringify(lock, null, 2)}\n`),
  ]);
  return catalogue;
}

async function main() {
  const catalogue = await importUnicode(parseImportArguments(process.argv.slice(2)));
  console.log(`Imported ${catalogue.emojis.length} fully-qualified emoji records`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
