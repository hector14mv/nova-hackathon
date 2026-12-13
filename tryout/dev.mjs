// The dev server also hosts an ephemeral, loopback-only MCP bridge. Vercel has no such route.
import { createServer } from 'node:http';
import { linkAccount, localBridge } from './mcp-bridge.mjs';
import { mcpSessions } from './mcp-sessions.mjs';
import { tryoutGenerator } from './api/generate-tryout.js';
import { readFileSync } from 'node:fs';
import { verifier } from './api/verify.js';
import { createNetwork } from './api/network.js';
import { fileURLToPath } from 'node:url';
import job from './api/job.js';
import handler from './api/claude.js';

export function createTryoutServer({networkFile,env={},ai=handler,generate}={}){
  const sessions=mcpSessions(),bridge=localBridge({sessions}),verify=verifier({TRYOUT_DEMO:'1',...env});
  const routes={'/api/mcp':bridge,'/api/verify':verify,'/api/verify/link':linkAccount({verify,sessions}),
    '/api/generate-tryout':tryoutGenerator({env,generate,sessions,stage:bridge.stageGenerated}),
    '/api/network':createNetwork({file:networkFile}),'/api/job':job,'/api/claude':ai};
  return createServer(async (req,res)=>{
    if(Object.hasOwn(routes,req.url)){
      let s='';
      req.setEncoding('utf8');
      for await (const x of req){
        s+=x;
        if(s.length>(req.url==='/api/mcp'?(req.headers.origin?5700000:1600000):90000)){res.writeHead(413);res.end();return}
      }
      req.body=s||'{}';
      return routes[req.url](req,res);
    }
    if(req.url!=='/'){res.statusCode=404;return res.end()}
    res.setHeader('content-type','text/html; charset=utf-8');
    res.end(readFileSync(new URL('public/index.html',import.meta.url),'utf8').replace('<html ','<html data-local-mcp '));
  });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||18432);
  const networkFile=fileURLToPath(new URL('.tryout-network.json',import.meta.url));
  const app=createTryoutServer({networkFile,env:process.env});
  app.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+app.address().port));
}
