import { assetPath } from './site-paths.js';

let cataloguePromise;

function assertRuntimeCatalogue(value) {
  if (
    !value ||
    value.schemaVersion !== 1 ||
    !Array.isArray(value.categories) ||
    !Array.isArray(value.emojis)
  ) {
    throw new TypeError('The emoji catalogue has an unsupported shape');
  }
  return value;
}

export async function loadCatalogue({ fetchImplementation = fetch, force = false } = {}) {
  if (!cataloguePromise || force) {
    cataloguePromise = fetchImplementation(assetPath('data/emojis.json'), {
      headers: { Accept: 'application/json' },
    })
      .then((response) => {
        if (!response.ok) throw new Error(`Catalogue request failed with ${response.status}`);
        return response.json();
      })
      .then(assertRuntimeCatalogue)
      .catch((error) => {
        cataloguePromise = undefined;
        throw error;
      });
  }
  return cataloguePromise;
}
