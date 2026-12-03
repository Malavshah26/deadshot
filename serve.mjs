// Tiny local server for development: node serve.mjs [port]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), port = +process.argv[2] || 5180;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
http.createServer(async (q, r) => {
  const file = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')));
  if (!file.startsWith(root + path.sep)) { r.writeHead(403).end(); return; }
  try { const d = await readFile(file); r.writeHead(200, { 'content-type': (types[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }).end(d); }
  catch { r.writeHead(404).end('not found'); }
}).listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
