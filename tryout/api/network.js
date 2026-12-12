// Single-process demo directory. Persist only the public fields, hashed bearer
// identifiers, mutual connections and their bounded message histories.
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { githubHandle } from '../src/app/3-profile.js';

const text=(x,len)=>typeof x==='string'?x.trim().slice(0,len):'';
const choices=x=>Array.isArray(x)?[...new Set(x.filter(k=>typeof k==='string'&&/^[a-zA-Z]{2,24}$/.test(k)))].slice(0,20):[];
const pairKey=(a,b)=>[a,b].sort().join(':');
const actions=['list','publish','remove','request','cancel','accept','decline','send','disconnect'];

function readState(file){
  if(file)try{return JSON.parse(readFileSync(file,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
  return {cards:[],edges:[]};
}
function writeState(file,cards,edges){
  if(!file)return;
  const temp=file+'.tmp';
  writeFileSync(temp,JSON.stringify({cards:[...cards],edges:[...edges]}),{mode:0o600});
  renameSync(temp,file);
}
export function createNetwork({file,now=Date.now}={}){
  const state=readState(file);
  let cards=new Map(state.cards),edges=new Map(state.edges);
  function commit(nextCards,nextEdges){
    writeState(file,nextCards,nextEdges);
    cards=nextCards;edges=nextEdges;
  }
  function expire(){
    const timestamp=now();
    const active=new Map([...cards].filter(([,record])=>record.until>timestamp));
    if(active.size!==cards.size)commit(active,new Map([...edges].filter(([,e])=>active.has(e.from)&&active.has(e.to))));
  }
  if(file){
    expire();
    setInterval(()=>{try{expire()}catch{console.warn('Directory cleanup failed')}},60000).unref();
  }
  return function network(req,res){
    const send=(code,v={})=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(v))};
    if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type'])||
      req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return send(403);
    try{
      const {token,action,profile,peer,message}=typeof req.body==='string'?JSON.parse(req.body):req.body;
      if(typeof token!=='string'||!/^[a-f0-9-]{36}$/.test(token)||!actions.includes(action))return send(400);
      const id=createHash('sha256').update(token).digest('hex');
      expire();
      const people=new Map(cards),next=new Map(edges);
      if(action==='remove'){
        people.delete(id);
        for(const [key,e] of next)if(e.from===id||e.to===id)next.delete(key);
      }else if(action==='publish'){
        const card={id,name:text(profile.name,64),headline:text(profile.headline,100),areas:choices(profile.areas),
          hobbies:choices(profile.hobbies),x:text(profile.x,15),linkedin:text(profile.linkedin,100),github:githubHandle(profile.github)};
        if(card.github===null||!card.name||!card.areas.length||!card.hobbies.length)return send(400);
        if(!people.has(id)&&people.size>=300)return send(429);
        people.set(id,{card,mapVisible:profile.mapVisible===true,until:now()+864e5});
      }else if(action!=='list'){
        if(!people.has(id)||!people.has(peer)||peer===id)return send(403);
        const key=pairKey(id,peer),edge=next.get(key);
        if(action==='request'){
          if(edge)return send(409);
          next.set(key,{from:id,to:peer,connected:false,messages:[]});
        }else if(action==='cancel'){
          if(!edge||edge.connected||edge.from!==id)return send(403);
          next.delete(key);
        }else if(action==='accept'||action==='decline'){
          if(!edge||edge.connected||edge.to!==id)return send(403);
          if(action==='accept')next.set(key,{...edge,connected:true});
          else next.delete(key);
        }else{
          if(!edge?.connected)return send(403);
          if(action==='disconnect')next.delete(key);
          else{
            if(typeof message!=='string'||!message.trim()||message.length>1500)return send(400);
            const item={id:randomUUID(),sender:id,text:message.trim(),at:now()};
            next.set(key,{...edge,messages:[...edge.messages.slice(-99),item]});
          }
        }
      }
      if(action!=='list')commit(people,next);
      const relations={};
      for(const edge of edges.values()){
        if(edge.from!==id&&edge.to!==id)continue;
        const mine=edge.from===id;
        relations[mine?edge.to:edge.from]={status:edge.connected?'connected':mine?'sent':'received',
          messages:edge.messages.map(({id:key,at,text,sender})=>({id:key,at,text,mine:sender===id}))};
      }
      // Show accepted, mutually opted-in edges one hop from a direct contact.
      // Sorted pairs omit who initiated each connection.
      const links=[];
      for(const {from,to,connected} of edges.values()){
        if(!connected||from===id||to===id)continue;
        if(!cards.get(from)?.mapVisible||!cards.get(to)?.mapVisible)continue;
        if(relations[from]?.status==='connected'||relations[to]?.status==='connected')links.push([from,to].sort());
      }
      send(200,{links,cards:[...cards.values()].map(v=>v.card).filter(c=>c.id!==id),relations,until:cards.get(id)?.until||0});
    }catch(error){send(error.code?503:400)}
  };
}
export default createNetwork();
