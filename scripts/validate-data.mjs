import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyOverrides, validateCatalogue, validateRedirects } from './lib/catalogue.mjs';
import { readJson } from './lib/file-system.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function validateData() {
  const [catalogue, overrides, redirects, reserved] = await Promise.all([
    readJson(path.join(ROOT, 'data', 'emojis.json')),
    readJson(path.join(ROOT, 'data', 'overrides.json')),
    readJson(path.join(ROOT, 'data', 'redirects.json')),
    readJson(path.join(ROOT, 'data', 'reserved-slugs.json')),
  ]);
  const merged = applyOverrides(validateCatalogue(catalogue, reserved), overrides);
  validateCatalogue(merged, reserved);
  validateRedirects(redirects, merged, reserved);
  return merged;
}

async function main() {
  const catalogue = await validateData();
  console.log(`Validated ${catalogue.emojis.length} emoji records`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
