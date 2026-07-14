import { createReadStream, watch } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number.parseInt(process.env.PORT || '4173', 10);
const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

function safeRequestPath(requestUrl) {
  const pathname = decodeURIComponent(new URL(requestUrl, `http://localhost:${PORT}`).pathname);
  const candidate = path.resolve(DIST, `.${pathname}`);
  if (!candidate.startsWith(`${DIST}${path.sep}`) && candidate !== DIST) return null;
  return candidate;
}

async function resolveFile(candidate) {
  try {
    const details = await stat(candidate);
    if (details.isDirectory()) return path.join(candidate, 'index.html');
    return candidate;
  } catch {
    return path.join(DIST, '404.html');
  }
}

async function main() {
  await build();
  const server = createServer(async (request, response) => {
    const candidate = safeRequestPath(request.url);
    if (!candidate) {
      response.writeHead(400).end('Bad request');
      return;
    }
    const file = await resolveFile(candidate);
    let status = 200;
    try {
      await stat(file);
      if (file.endsWith('404.html')) status = 404;
    } catch {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(status, {
      'Content-Type': MIME_TYPES[path.extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    createReadStream(file).pipe(response);
  });
  server.listen(PORT, '127.0.0.1', () => {
    console.log(`Emoji Copy is available at http://localhost:${PORT}/`);
  });

  let timer;
  for (const directory of ['data', 'public', 'templates', 'scripts']) {
    watch(path.join(ROOT, directory), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        try {
          await build();
          console.log('Rebuilt successfully');
        } catch (error) {
          console.error(`Build failed: ${error.message}`);
        }
      }, 120);
    });
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
