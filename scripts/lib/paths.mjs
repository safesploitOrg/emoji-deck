import path from 'node:path';

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function readSiteConfiguration(environment = process.env) {
  const value = environment.SITE_URL || 'http://localhost:4173/';
  let siteUrl;
  try {
    siteUrl = new URL(value);
  } catch {
    throw new Error(`SITE_URL must be an absolute HTTP(S) URL: ${value}`);
  }
  if (!['http:', 'https:'].includes(siteUrl.protocol)) {
    throw new Error('SITE_URL must use HTTP or HTTPS');
  }
  siteUrl.search = '';
  siteUrl.hash = '';
  siteUrl.pathname = normaliseBasePath(siteUrl.pathname);
  return { siteUrl: siteUrl.href, basePath: siteUrl.pathname };
}

export function normaliseBasePath(value) {
  const segments = String(value || '/')
    .split('/')
    .filter(Boolean);
  return segments.length ? `/${segments.join('/')}/` : '/';
}

export function sitePath(basePath, relative = '') {
  const clean = String(relative).replace(/^\/+|\/+$/g, '');
  return clean ? `${normaliseBasePath(basePath)}${clean}/` : normaliseBasePath(basePath);
}

export function assertSafeOutputPath(root, ...parts) {
  const candidate = path.resolve(root, ...parts);
  const relative = path.relative(path.resolve(root), candidate);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`Unsafe output path: ${parts.join('/')}`);
  }
  return candidate;
}
