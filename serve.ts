// Chain-Reaction Physics Lab: tiny static server for local play-testing.
// Serves game/ at http://localhost:8080. Node 22 standard library only.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = resolve(join(fileURLToPath(import.meta.url), '..', 'game'));
const portValue = Number.parseInt(process.env.PORT || '8080', 10);
const port = Number.isFinite(portValue) ? portValue : 8080;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function safePath(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0] || '/');
  const wanted = clean === '/' ? '/index.html' : clean;
  const joined = resolve(join(gameDir, wanted));
  const inside = joined === gameDir || joined.startsWith(gameDir + '/');
  const out = inside ? joined : join(gameDir, 'index.html');
  return out;
}

const server = createServer((req, res) => {
  const path = safePath(req.url || '/');
  const found = existsSync(path);
  const isFile = found && statSync(path).isFile();
  if (isFile === false) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('not found\n');
    return;
  }
  const type = types[extname(path)] || 'application/octet-stream';
  res.writeHead(200, { 'content-type': type });
  createReadStream(path).pipe(res);
});

server.listen(port, () => {
  const line = 'Chain-Reaction Physics Lab at http://localhost:' + port + '/';
  console.log(line);
});
