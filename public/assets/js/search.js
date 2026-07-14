const SEPARATOR_PATTERN = /[\p{P}\p{S}]+/gu;
const SPACE_PATTERN = /\s+/g;

export function normaliseSearchText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase('en')
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(SEPARATOR_PATTERN, ' ')
    .replace(SPACE_PATTERN, ' ')
    .trim();
}

export function tokenise(value) {
  const normalised = normaliseSearchText(value).slice(0, 100);
  return normalised ? normalised.split(' ') : [];
}

export function createSearchRecord(emoji) {
  const name = normaliseSearchText(emoji.name);
  const slug = normaliseSearchText(emoji.slug);
  const aliases = emoji.aliases.map(normaliseSearchText);
  const keywords = emoji.keywords.map(normaliseSearchText);
  const category = normaliseSearchText(emoji.category);
  const subgroup = normaliseSearchText(emoji.subgroup);
  return {
    emoji,
    name,
    slug,
    aliases,
    keywords,
    category,
    subgroup,
    combined: [name, slug, ...aliases, ...keywords, category, subgroup].join(' '),
  };
}

export function createSearchIndex(emojis) {
  return emojis.map(createSearchRecord);
}

export function scoreRecord(record, rawQuery) {
  const query = normaliseSearchText(rawQuery).slice(0, 100);
  if (!query) return 1;
  const queryTokens = tokenise(query);
  if (record.emoji.emoji === rawQuery.trim()) return 1000;
  if (record.slug === query) return 900;
  if (record.name === query) return 850;
  if (record.aliases.includes(query)) return 800;
  if (record.name.startsWith(query) || record.aliases.some((alias) => alias.startsWith(query))) {
    return 700;
  }
  if (queryTokens.every((token) => record.keywords.includes(token))) return 600;
  if (queryTokens.every((token) => record.combined.includes(token))) return 500;
  if (record.category.includes(query) || record.subgroup.includes(query)) return 400;
  return 0;
}

export function search(index, query = '', category = '') {
  return index
    .map((record) => ({ record, score: scoreRecord(record, query) }))
    .filter(({ record, score }) => score > 0 && (!category || record.emoji.category === category))
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      if (
        !query &&
        Boolean(left.record.emoji.variantOf) !== Boolean(right.record.emoji.variantOf)
      ) {
        return left.record.emoji.variantOf ? 1 : -1;
      }
      return left.record.emoji.sortOrder - right.record.emoji.sortOrder;
    })
    .map(({ record }) => record.emoji);
}
