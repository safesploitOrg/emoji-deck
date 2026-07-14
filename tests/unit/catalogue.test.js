import { describe, expect, it } from 'vitest';
import {
  applyOverrides,
  validateCatalogue,
  validateRedirects,
} from '../../scripts/lib/catalogue.mjs';

const record = {
  id: '1f44b',
  emoji: '👋',
  name: 'Waving hand',
  slug: 'waving-hand',
  category: 'people-body',
  subgroup: 'hand-fingers-open',
  keywords: ['hand', 'wave'],
  aliases: [],
  codepoints: ['U+1F44B'],
  unicodeVersion: '6.0',
  sortOrder: 1,
  variantOf: null,
};

function fixture(emojis = [record]) {
  return {
    schemaVersion: 1,
    unicodeVersion: '17.0',
    locale: 'en',
    categories: [{ id: 'people-body', label: 'People & Body', order: 1 }],
    emojis,
  };
}

describe('catalogue validation', () => {
  it('accepts a valid catalogue and applies additive overrides', () => {
    const catalogue = validateCatalogue(fixture(), ['assets']);
    const merged = applyOverrides(catalogue, { '1f44b': { aliases: ['hello'] } });
    expect(merged.emojis[0].aliases).toEqual(['hello']);
  });

  it.each([
    [
      'duplicate slug',
      [{ ...record }, { ...record, id: '1f44d', emoji: '👍', codepoints: ['U+1F44D'] }],
    ],
    ['reserved slug', [{ ...record, slug: 'assets' }]],
    ['unknown category', [{ ...record, category: 'missing' }]],
    ['bad code points', [{ ...record, codepoints: ['U+0000'] }]],
    ['bad sort order', [{ ...record, sortOrder: -1 }]],
  ])('rejects %s', (_, emojis) => {
    expect(() => validateCatalogue(fixture(emojis), ['assets'])).toThrow();
  });

  it('rejects missing variant targets and cycles', () => {
    expect(() => validateCatalogue(fixture([{ ...record, variantOf: 'missing' }]), [])).toThrow(
      /variantOf/,
    );
    expect(() => validateCatalogue(fixture([{ ...record, variantOf: record.id }]), [])).toThrow(
      /cycle/,
    );
  });

  it('validates direct canonical redirects only', () => {
    const catalogue = fixture();
    expect(validateRedirects({ wave: 'waving-hand' }, catalogue)).toEqual({
      wave: 'waving-hand',
    });
    expect(() => validateRedirects({ wave: 'missing' }, catalogue)).toThrow();
    expect(() => validateRedirects({ wave: 'legacy', legacy: 'waving-hand' }, catalogue)).toThrow();
  });
});
