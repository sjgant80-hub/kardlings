#!/usr/bin/env node
// tools/serve.mjs — a local static server for trying the page (the live site is GitHub Pages; this is only for development).
//   node tools/serve.mjs [port]
// Change a file and reload: the two pages and sw.js, which name every file by its sum, are handed out as they should read for
// the files as they are now. Before you publish, node tools/shell-list.mjs writes them so.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { written, stale } from './shell-list.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), port = Number(process.argv[2] || 8765);
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.csv': 'text/csv', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml' };
const NAMING = ['index.html', 'talk.html', 'sw.js']; let told = '';
/** one of the three that name the others, for the files as they are now */
function now(name) { const old = stale().join(', '); if (old && old !== told) console.log(old + ': renewed for this visit. Before you publish: node tools/shell-list.mjs'); told = old; return Buffer.from(written()[name]); }
createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '');
  if (path.includes('..')) { res.writeHead(403).end(); return; }
  try {
    const name = path || 'index.html', body = NAMING.includes(name) ? now(name) : await readFile(join(ROOT, path));
    res.writeHead(200, { 'content-type': TYPES[extname(name)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(port, () => console.log('serving ' + ROOT + ' on http://localhost:' + port));
