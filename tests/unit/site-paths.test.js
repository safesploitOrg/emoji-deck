import { describe, expect, it } from 'vitest';
import {
  assetPath,
  getBasePath,
  normaliseBasePath,
  sitePath,
} from '../../public/assets/js/site-paths.js';

describe('site paths', () => {
  it('normalises root and project paths', () => {
    expect(normaliseBasePath('/')).toBe('/');
    expect(normaliseBasePath('emoji-copy')).toBe('/emoji-copy/');
    expect(normaliseBasePath('//emoji-copy//')).toBe('/emoji-copy/');
  });

  it('constructs route and asset paths', () => {
    expect(sitePath('waving-hand', '/emoji-copy/')).toBe('/emoji-copy/waving-hand/');
    expect(sitePath('', '/emoji-copy/')).toBe('/emoji-copy/');
    expect(assetPath('/data/emojis.json', '/emoji-copy/')).toBe(
      '/emoji-copy/assets/data/emojis.json',
    );
  });

  it('reads the generated base-path metadata', () => {
    document.head.innerHTML = '<meta name="site-base-path" content="/deck/">';
    expect(getBasePath(document)).toBe('/deck/');
  });
});
