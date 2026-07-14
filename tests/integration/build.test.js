import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { build } from '../../scripts/build.mjs';

const root = path.resolve(import.meta.dirname, '../..');

describe.sequential('build', () => {
  it.each([
    ['domain root', 'https://example.com/', '/'],
    ['project path', 'https://owner.github.io/emoji-copy/', '/emoji-copy/'],
  ])('generates routes for a %s', async (_, siteUrl, basePath) => {
    const result = await build({ environment: { SITE_URL: siteUrl } });
    expect(result.configuration.basePath).toBe(basePath);
    const detail = await readFile(path.join(root, 'dist/waving-hand/index.html'), 'utf8');
    expect(detail).toContain('Waving hand emoji 👋');
    expect(detail).toContain(`href="${siteUrl}waving-hand/"`);
    expect(detail).toContain(`src="${basePath}assets/js/detail.js"`);
    const runtime = JSON.parse(await readFile(path.join(root, 'dist/assets/data/emojis.json')));
    expect(runtime.emojis.find((emoji) => emoji.slug === 'waving-hand').aliases).toContain('hello');
  });

  afterAll(async () => {
    await build({ environment: { SITE_URL: 'http://localhost:4173/' } });
  });
});
