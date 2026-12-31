// 내 컴퓨터에서 돌려 보기: node scripts/dev.mjs  →  http://localhost:3000
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const api = { search: (await import('../api/search.js')).default, explain: (await import('../api/explain.js')).default, page: (await import('../api/page.js')).default, og: (await import('../api/og.js')).default, mix: (await import('../api/mix.js')).default };
const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  const fn = /^\/(a|p|sitemap\.xml|m\/[^/]+)$/.test(path) ? api.page : api[path.match(/^\/api\/(\w+)$/)?.[1]]; // vercel.json의 rewrites와 같다
  if (fn) return fn(req, res);
  try {
    const file = join(root, 'public', normalize(decodeURIComponent(path === '/' ? '/index.html' : path)).replace(/^(\.\.[/\\])+/, ''));
    const body = await readFile(file);
    res.setHeader('Content-Type', type[extname(file)] || 'application/octet-stream'); res.end(body);
  } catch { res.statusCode = 404; res.end('not found'); }
}).listen(process.env.PORT || 3000, () => console.log(`http://localhost:${process.env.PORT || 3000}`));
