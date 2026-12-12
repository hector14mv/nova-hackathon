// Ephemeral, opt-in networking for a single demo server. Store public fields only.
import { createHash } from 'node:crypto';
import { githubHandle } from '../src/app/3-profile.js';
const cards=new Map();
const text=(x,len)=>typeof x==='string'?x.trim().slice(0,len):'';
const choices=x=>Array.isArray(x)?[...new Set(x.filter(k=>typeof k==='string'&&/^[a-zA-Z]{2,24}$/.test(k)))].slice(0,20):[];
export default function network(req,res){
  const send=(code,v)=>{res.writeHead(code,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(v))};
  if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type'])||
    req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return send(403,{});
  try{
    const {token,action,profile}=typeof req.body==='string'?JSON.parse(req.body):req.body;
    if(!/^[a-f0-9-]{36}$/.test(token)||!['list','publish','remove'].includes(action))return send(400,{});
    const id=createHash('sha256').update(token).digest('hex');
    for(const [key,record] of cards)if(record.until<Date.now())cards.delete(key);
    if(action==='remove')cards.delete(id);
    if(action==='publish'){
      const card={id,name:text(profile.name,64),headline:text(profile.headline,100),areas:choices(profile.areas),
        hobbies:choices(profile.hobbies),x:text(profile.x,15),linkedin:text(profile.linkedin,100),github:githubHandle(profile.github)};
      if(card.github===null||!card.name||!card.areas.length||!card.hobbies.length)return send(400,{});
      if(!cards.has(id)&&cards.size>=300)return send(429,{});
      cards.set(id,{card,until:Date.now()+864e5});
    }
    send(200,{cards:[...cards.values()].map(v=>v.card).filter(c=>c.id!==id)});
  }catch{send(400,{})}
}
