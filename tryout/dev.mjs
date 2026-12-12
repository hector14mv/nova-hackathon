// Local server with the same shape as Vercel: static page plus /api/claude.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { verifier } from './api/verify.js';
import { createNetwork } from './api/network.js';
import { fileURLToPath } from 'node:url';
const network=createNetwork({file:fileURLToPath(new URL('.tryout-network.json',import.meta.url))});
import job from './api/job.js';
import handler from './api/claude.js';
const port = process.env.PORT || 18432;
const verify=verifier({TRYOUT_DEMO:'1',...process.env});
const routes={'/api/verify':verify,'/api/network':network,'/api/job':job,'/api/claude':handler};
createServer(async (req, res) => {
  if (Object.hasOwn(routes,req.url)) {
    let s = '';
    for await (const x of req) {
      s += x;
      if (s.length > 90000) { res.writeHead(413); res.end(); return; }
    }
    req.body = s || '{}';
    return routes[req.url](req,res);
  }
  if (req.url !== '/') { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(readFileSync(new URL('public/index.html', import.meta.url)));
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
