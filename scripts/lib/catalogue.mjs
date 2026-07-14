import { codepointsFor, idFor } from './unicode.mjs';
import { SLUG_PATTERN } from './paths.mjs';

const TOP_LEVEL_FIELDS = ['schemaVersion', 'unicodeVersion', 'locale', 'categories', 'emojis'];
const CATEGORY_FIELDS = ['id', 'label', 'order'];
const EMOJI_FIELDS = [
  'id',
  'emoji',
  'name',
  'slug',
  'category',
  'subgroup',
  'keywords',
  'aliases',
  'codepoints',
  'unicodeVersion',
  'sortOrder',
  'variantOf',
];

function assertExactFields(value, allowed, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
  const missing = allowed.filter((key) => !(key in value));
  if (unknown.length) throw new Error(`${label} contains unknown field(s): ${unknown.join(', ')}`);
  if (missing.length) throw new Error(`${label} is missing field(s): ${missing.join(', ')}`);
}

function assertUniqueNormalisedStrings(values, label) {
  if (!Array.isArray(values) || values.some((value) => typeof value !== 'string')) {
    throw new Error(`${label} must contain only strings`);
  }
  const normalised = values.map((value) => value.normalize('NFKC').trim().toLocaleLowerCase('en'));
  if (new Set(normalised).size !== normalised.length) {
    throw new Error(`${label} contains duplicate values`);
  }
}

function assertUnique(value, seen, label) {
  if (seen.has(value)) throw new Error(`Duplicate ${label}: ${value}`);
  seen.add(value);
}

export function validateCatalogue(catalogue, reservedSlugs = []) {
  assertExactFields(catalogue, TOP_LEVEL_FIELDS, 'Catalogue');
  if (catalogue.schemaVersion !== 1) throw new Error('Unsupported schemaVersion');
  if (catalogue.locale !== 'en') throw new Error('Only the en locale is supported');
  if (!Array.isArray(catalogue.categories) || !catalogue.categories.length) {
    throw new Error('Catalogue categories must be a non-empty array');
  }
  if (!Array.isArray(catalogue.emojis) || !catalogue.emojis.length) {
    throw new Error('Catalogue emojis must be a non-empty array');
  }

  const categoryIds = new Set();
  const categoryOrders = new Set();
  for (const [index, category] of catalogue.categories.entries()) {
    assertExactFields(category, CATEGORY_FIELDS, `Category ${index}`);
    if (
      !category.id ||
      !category.label ||
      !Number.isInteger(category.order) ||
      category.order < 0
    ) {
      throw new Error(`Category ${index} is invalid`);
    }
    assertUnique(category.id, categoryIds, 'category ID');
    assertUnique(category.order, categoryOrders, 'category order');
  }

  const ids = new Set();
  const slugs = new Set();
  const sequences = new Set();
  const reserved = new Set(reservedSlugs);
  for (const [index, emoji] of catalogue.emojis.entries()) {
    const label = `Emoji ${index}`;
    assertExactFields(emoji, EMOJI_FIELDS, label);
    if (!emoji.id || idFor(emoji.emoji) !== emoji.id) {
      throw new Error(`${label} ID does not match its Unicode sequence`);
    }
    if (!emoji.name || !emoji.subgroup || !emoji.unicodeVersion) {
      throw new Error(`${label} contains an empty required string`);
    }
    if (!SLUG_PATTERN.test(emoji.slug) || reserved.has(emoji.slug)) {
      throw new Error(`Unsafe or reserved slug: ${emoji.slug}`);
    }
    if (!categoryIds.has(emoji.category)) throw new Error(`Unknown category: ${emoji.category}`);
    if (!Number.isInteger(emoji.sortOrder) || emoji.sortOrder < 0) {
      throw new Error(`Invalid sortOrder for ${emoji.slug}`);
    }
    assertUniqueNormalisedStrings(emoji.keywords, `${emoji.slug} keywords`);
    assertUniqueNormalisedStrings(emoji.aliases, `${emoji.slug} aliases`);
    if (JSON.stringify(codepointsFor(emoji.emoji)) !== JSON.stringify(emoji.codepoints)) {
      throw new Error(`Code points do not reconstruct ${emoji.slug}`);
    }
    assertUnique(emoji.id, ids, 'emoji ID');
    assertUnique(emoji.slug, slugs, 'slug');
    assertUnique(emoji.emoji, sequences, 'emoji sequence');
  }

  const byId = new Map(catalogue.emojis.map((emoji) => [emoji.id, emoji]));
  for (const emoji of catalogue.emojis) {
    if (emoji.variantOf !== null && !byId.has(emoji.variantOf)) {
      throw new Error(`Unknown variantOf reference for ${emoji.slug}`);
    }
    const visited = new Set([emoji.id]);
    let parent = emoji.variantOf;
    while (parent) {
      if (visited.has(parent)) throw new Error(`Variant cycle involving ${emoji.slug}`);
      visited.add(parent);
      parent = byId.get(parent)?.variantOf;
    }
  }
  return catalogue;
}

export function applyOverrides(catalogue, overrides) {
  const knownIds = new Set(catalogue.emojis.map((emoji) => emoji.id));
  for (const id of Object.keys(overrides)) {
    if (!knownIds.has(id)) throw new Error(`Override refers to unknown emoji ID: ${id}`);
    const allowed = ['aliases', 'keywords', 'name', 'slug'];
    const unknown = Object.keys(overrides[id]).filter((key) => !allowed.includes(key));
    if (unknown.length)
      throw new Error(`Unsupported override field for ${id}: ${unknown.join(', ')}`);
  }
  return {
    ...catalogue,
    emojis: catalogue.emojis.map((emoji) => {
      const override = overrides[emoji.id];
      if (!override) return { ...emoji };
      const merged = { ...emoji, ...override };
      if (override.aliases) merged.aliases = [...new Set([...emoji.aliases, ...override.aliases])];
      if (override.keywords)
        merged.keywords = [...new Set([...emoji.keywords, ...override.keywords])];
      return merged;
    }),
  };
}

export function validateRedirects(redirects, catalogue, reservedSlugs = []) {
  if (!redirects || typeof redirects !== 'object' || Array.isArray(redirects)) {
    throw new Error('Redirects must be an object');
  }
  const canonical = new Set(catalogue.emojis.map((emoji) => emoji.slug));
  const reserved = new Set(reservedSlugs);
  for (const [source, target] of Object.entries(redirects)) {
    if (!SLUG_PATTERN.test(source) || reserved.has(source) || canonical.has(source)) {
      throw new Error(`Invalid redirect source: ${source}`);
    }
    if (!canonical.has(target)) throw new Error(`Redirect target is not canonical: ${target}`);
    if (source === target || target in redirects)
      throw new Error(`Redirect chain or loop: ${source}`);
  }
  return redirects;
}
