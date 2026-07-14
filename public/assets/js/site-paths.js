export function normaliseBasePath(value = '/') {
  const parts = String(value).split('/').filter(Boolean);
  return parts.length ? `/${parts.join('/')}/` : '/';
}

export function getBasePath(documentObject = document) {
  return normaliseBasePath(
    documentObject.querySelector('meta[name="site-base-path"]')?.getAttribute('content') || '/',
  );
}

export function sitePath(relative = '', basePath = getBasePath()) {
  const clean = String(relative).replace(/^\/+|\/+$/g, '');
  return clean ? `${normaliseBasePath(basePath)}${clean}/` : normaliseBasePath(basePath);
}

export function assetPath(relative, basePath = getBasePath()) {
  const clean = String(relative).replace(/^\/+/, '');
  return `${normaliseBasePath(basePath)}assets/${clean}`;
}
