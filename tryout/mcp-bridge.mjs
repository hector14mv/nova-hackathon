// Local dev server only. No account data, browser storage access or live application endpoints.
import {materialTransfers} from './mcp-materials.mjs';
import { randomBytes } from 'node:crypto';
import { mcpSessions } from './mcp-sessions.mjs';
import { publicOpening, visibleOpenings } from './src/app/3-openings.js';

const MINUTE=60000, builtin=new Set(visibleOpenings().map(c=>c.id));
const validToken=s=>typeof s==='string'&&/^[a-f0-9]{48}$/.test(s);
const validOwner=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s);
const validKey=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(s);

// Repeat the projection at the bridge boundary. A browser cannot add private fields to the feed.
export function fromPreview(r){
  if(!r||!validKey(r.id)||builtin.has(r.id)||!['company','role'].every(k=>typeof r[k]==='string'&&r[k].trim()))
    throw Error('Invalid public preview');
  return publicOpening({id:r.id,co:r.company,role:r.role,place:r.location,
    type:r.type,sector:r.sector,kind:r.kind,format:r.format,policy:r.videoPolicy,answers:r.followUps,
    hours:r.estimatedHours??r.timeLimitHours});
}
export function localBridge({now=Date.now,sessions=mcpSessions(now)}={}){
  const transfers=materialTransfers(now);
  const drafts=new Map(),catalogs=new Map();
  const prune=()=>{transfers.prune();sessions.prune();for(const table of [drafts,catalogs])for(const [id,item] of table)if(item.expires<=now())table.delete(id)};
  // Expire drafts even when nobody makes another request. Never write them to disk.
  const timer=setInterval(prune,MINUTE);
  timer.unref();
  const handle=(req,res)=>{
    const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value))};
    const fail=(status=400)=>send(status,{error:'Unavailable local request'});
    const {host,origin}=req.headers;
    if(req.method!=='POST'||! /^(127\.0\.0\.1|localhost):[0-9]{1,5}$/.test(host||'')||
       req.headers['x-tryout-local']!=='1'||req.headers['content-type']!=='application/json')return fail(403);
    if(origin!==undefined&&origin!=='http://'+host)return fail(403);
    try{
      const data=JSON.parse(req.body);
      const {action,kind,token,owner}=data;
      // Browsers read only a handoff they possess and update their own opted-in catalogue.
      // The local MCP process can read public listings or stage a draft, never take one back.
      if(origin?!['take','sync','share'].includes(action):!['stage','catalog','collect','redeem','session','authorize'].includes(action))return fail(403);
      prune();
      // The role comes from the session table, never from the request.
      const session=req.headers['x-tryout-session'];
      if(action==='redeem'){
        const linked=sessions.redeem(data.code);
        return linked?send(200,linked):fail(404);
      }
      if(action==='session'){
        const account=sessions.get(session);
        return account?send(200,account):fail(404);
      }
      if(action==='authorize')return sessions.may(session,data.tool)?send(200,{allowed:true}):fail(403);
      const needs={stage:kind==='company'?'create_challenge_draft':'apply_to_challenge',collect:'download_challenge_materials'}[action];
      if(needs&&!sessions.may(session,needs))return fail(403);
      if(action==='share')return transfers.upload(data)?send(200,{shared:true}):fail(404);
      if(action==='collect'){
        const result=transfers.take(data);
        return result?send(200,result):fail(404);
      }
      if(action==='stage'){
        if(!['candidate','company'].includes(kind)||!data.draft||typeof data.draft!=='object'||Array.isArray(data.draft)||data.draft.generated)return fail();
        if(drafts.size>=96)return fail(429);
        const id=randomBytes(24).toString('hex'),expires=now()+15*MINUTE;
        const ticket=kind==='candidate'&&data.materials===true&&validKey(data.draft.id)
          ?transfers.issue(data.draft.id,expires):null;
        drafts.set(id,{kind,draft:data.draft,expires,share:ticket?.share});
        return send(200,{token:id,expires,collect:ticket?.collect});
      }
      if(action==='take'){
        const item=validToken(token)&&drafts.get(token);
        if(!item||item.kind!==kind)return fail(404);
        drafts.delete(token);
        return send(200,{draft:item.draft,share:item.share});
      }
      if(action==='sync'){
        if(!validOwner(owner)||!Array.isArray(data.openings)||data.openings.length>100)return fail();
        if(!catalogs.has(owner)&&catalogs.size>=32)return fail(429);
        const openings=data.openings.map(fromPreview);
        if(openings.length)catalogs.set(owner,{openings,expires:now()+8*60*MINUTE});
        else catalogs.delete(owner);
        return send(200,{count:openings.length});
      }
      if(action==='catalog')return send(200,{openings:[...catalogs.values()].flatMap(x=>x.openings)});
      return fail();
    }catch{return fail()}
  };
  // Only the generation endpoint can hand over a draft marked as agent output.
  handle.stageGenerated=draft=>{
    prune();
    const token=randomBytes(24).toString('hex'),expires=now()+15*MINUTE;
    drafts.set(token,{kind:'company',draft,expires});
    return {token,expires};
  };
  return handle;
}
// POST /api/verify/link. A person asks for a code in the browser. It sits under /api/verify to receive the signed verification cookie.
export function linkAccount({verify,sessions}){
  return async (req,res)=>{
    const send=(status,value)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(value))};
    const {host,origin}=req.headers;
    if(req.method!=='POST'||!/^(127\.0\.0\.1|localhost):[0-9]{1,5}$/.test(host||'')||origin!=='http://'+host||
       req.headers['x-tryout-local']!=='1')return send(403,{});
    try{
      const {role,subject}=JSON.parse(req.body);
      if(!['employer','candidate'].includes(role))return send(400,{});
      let proof;
      await verify({method:'POST',headers:req.headers,socket:req.socket,body:{kind:role==='employer'?'business':'user',subject,action:'check'}},
        {writeHead(){},setHeader(){},end(body){proof=JSON.parse(body)}});
      // Without a provider the simulation lives in the browser. The session says so.
      const state=proof?.mode==='demo'?'simulated':proof?.state==='approved'?'verified':'';
      if(!state)return send(403,{});
      const ticket=sessions.issue(role,role==='employer'?subject:'Candidate profile',state);
      return ticket?send(200,ticket):send(400,{});
    }catch{return send(400,{})}
  };
}
