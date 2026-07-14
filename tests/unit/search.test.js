import { describe, expect, it } from 'vitest';
import {
  createSearchIndex,
  normaliseSearchText,
  scoreRecord,
  search,
  tokenise,
} from '../../public/assets/js/search.js';

const emojis = [
  {
    id: '1f44b',
    emoji: '👋',
    name: 'Waving hand',
    slug: 'waving-hand',
    category: 'people-body',
    subgroup: 'hand-fingers-open',
    keywords: ['hand', 'wave'],
    aliases: ['hello', 'goodbye'],
    sortOrder: 10,
    variantOf: null,
  },
  {
    id: '1f44b-1f3fb',
    emoji: '👋🏻',
    name: 'Waving hand: light skin tone',
    slug: 'waving-hand-light-skin-tone',
    category: 'people-body',
    subgroup: 'hand-fingers-open',
    keywords: ['hand', 'wave', 'light skin tone'],
    aliases: [],
    sortOrder: 11,
    variantOf: '1f44b',
  },
  {
    id: '1f512',
    emoji: '🔒',
    name: 'Locked',
    slug: 'locked',
    category: 'objects',
    subgroup: 'lock',
    keywords: ['secure'],
    aliases: ['security'],
    sortOrder: 20,
    variantOf: null,
  },
];

describe('search', () => {
  it('normalises punctuation, separators, whitespace and case', () => {
    expect(normaliseSearchText('  Waving_HAND--hello! ')).toBe('waving hand hello');
    expect(tokenise('hello   wave')).toEqual(['hello', 'wave']);
    expect(tokenise('')).toEqual([]);
  });

  it('ranks exact emoji, slug, name and alias matches deterministically', () => {
    const index = createSearchIndex(emojis);
    expect(search(index, '👋')[0].id).toBe('1f44b');
    expect(search(index, 'waving-hand')[0].id).toBe('1f44b');
    expect(search(index, 'Waving hand')[0].id).toBe('1f44b');
    expect(search(index, 'hello')[0].id).toBe('1f44b');
    expect(search(index, 'security')[0].id).toBe('1f512');
  });

  it('searches keywords, categories and subgroups and filters categories', () => {
    const index = createSearchIndex(emojis);
    expect(search(index, 'secure').map((emoji) => emoji.slug)).toEqual(['locked']);
    expect(search(index, 'fingers open').map((emoji) => emoji.id)).toContain('1f44b');
    expect(search(index, '', 'objects').map((emoji) => emoji.slug)).toEqual(['locked']);
  });

  it('puts base records before variants in default ordering', () => {
    const index = createSearchIndex(emojis);
    expect(
      search(index, '')
        .slice(0, 2)
        .map((emoji) => emoji.id),
    ).toEqual(['1f44b', '1f512']);
  });

  it('returns zero for unrelated queries and clamps long input', () => {
    const [record] = createSearchIndex(emojis);
    expect(scoreRecord(record, 'spaceship')).toBe(0);
    expect(search([record], 'x'.repeat(200))).toEqual([]);
  });
});
