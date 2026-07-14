import { describe, expect, it } from 'vitest';
import {
  createImportedCatalogue,
  parseCldrAnnotations,
  parseEmojiTest,
  parseImportArguments,
} from '../../scripts/import-unicode.mjs';

const emojiTest = `# group: People & Body
# subgroup: hand-fingers-open
1F44B                                      ; fully-qualified     # 👋 E0.6 waving hand
1F44B 1F3FB                                ; fully-qualified     # 👋🏻 E1.0 waving hand: light skin tone
1F44B FE0F                                 ; minimally-qualified # 👋️ E0.6 waving hand
`;

const cldr = {
  annotations: {
    annotations: {
      '👋': { tts: ['waving hand'], default: ['hand', 'wave'] },
      '👋🏻': {
        tts: ['waving hand: light skin tone'],
        default: ['hand', 'light skin tone', 'wave'],
      },
    },
  },
};

const existing = {
  emojis: [
    {
      id: '1f44b',
      slug: 'published-wave',
      aliases: ['hello'],
    },
  ],
};

describe('controlled Unicode importer', () => {
  it('requires explicit local inputs and release versions', () => {
    expect(() => parseImportArguments([])).toThrow(/Controlled import/);
    expect(
      parseImportArguments([
        '--emoji-test=/tmp/emoji-test.txt',
        '--cldr-annotations=/tmp/annotations.json',
        '--unicode-version=17.0',
        '--cldr-version=47.0',
      ]),
    ).toMatchObject({ 'unicode-version': '17.0' });
  });

  it('reads only fully-qualified emoji-test records', () => {
    const records = parseEmojiTest(emojiTest);
    expect(records).toHaveLength(2);
    expect(records[1].codepoints).toEqual(['U+1F44B', 'U+1F3FB']);
  });

  it('finds CLDR annotation data in its nested release structure', () => {
    expect(parseCldrAnnotations(cldr).get('👋')).toEqual({
      name: 'waving hand',
      keywords: ['hand', 'wave'],
    });
  });

  it('preserves published slugs and aliases and links tone variants', () => {
    const catalogue = createImportedCatalogue({
      emojiTest,
      cldr,
      existing,
      unicodeVersion: '17.0',
      reservedSlugs: [],
    });
    expect(catalogue.emojis[0]).toMatchObject({
      slug: 'published-wave',
      aliases: ['hello'],
    });
    expect(catalogue.emojis[1].variantOf).toBe('1f44b');
  });
});
