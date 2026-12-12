// Local server with the same shape as Vercel: static page plus /api/claude.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import handler from './api/claude.js';
const port = process.env.PORT || 18432;
createServer(async (req, res) => {
  if (req.url === '/api/claude') { let s = ''; for await (const x of req) s += x; req.body = s || '{}'; return handler(req, res); }
  if (req.url !== '/') { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(readFileSync(new URL('public/index.html', import.meta.url)));
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
