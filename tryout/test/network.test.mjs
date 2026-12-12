import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createNetwork } from '../api/network.js';

const [a,b,c]=[randomUUID(),randomUUID(),randomUUID()];
const id=token=>createHash('sha256').update(token).digest('hex');
function call(handler,token,action,peer,message){
  const profile={name:'Guest',areas:['eng'],hobbies:['hArt'],cv:'PRIVATE',applications:['PRIVATE']};
  const res={writeHead(code){this.code=code},end(text){this.data=JSON.parse(text)}};
  handler({method:'POST',headers:{'content-type':'application/json'},body:{token,action,peer:peer&&id(peer),message,profile}},res);
  return res;
}
test('only the recipient can accept and chat history is private to the pair',()=>{
  const send=call.bind(null,createNetwork());
  send(a,'publish');
  assert.equal(send(b,'request',a).code,403);
  send(b,'publish');send(c,'publish');
  assert.equal(send(a,'request',a).code,403);
  assert.equal(send(a,'request',b).data.relations[id(b)].status,'sent');
  assert.equal(send(a,'accept',b).code,403);
  assert.equal(send(b,'cancel',a).code,403);
  assert.equal(send(a,'send',b,'hello').code,403);
  assert.equal(send(b,'request',a).code,409);
  assert.equal(send(b,'list').data.relations[id(a)].status,'received');
  send(b,'decline',a);send(b,'request',a);send(b,'cancel',a);
  assert.deepEqual(send(a,'list').data.relations,{});
  send(a,'request',b);send(b,'accept',a);
  assert.equal(send(a,'send',b,'   ').code,400);
  assert.equal(send(a,'send',b,'!'.repeat(1501)).code,400);
  assert.equal(send(a,'send',b,'hey').data.relations[id(b)].messages[0].mine,true);
  assert.equal(send(b,'list').data.relations[id(a)].messages[0].mine,false);
  assert.equal(send(c,'send',b,'hey').code,403);
  assert.deepEqual(send(c,'list').data.relations,{});
  assert.equal(send(c,'disconnect',a).code,403);
  for(let i=0;i<101;i++)send(b,'send',a,'note '+i);
  const items=send(a,'list').data.relations[id(b)].messages;
  assert.equal(items.length,100);
  assert.equal(items[0].text,'note 1');
  send(b,'disconnect',a);
  assert.deepEqual(send(a,'list').data.relations,{});
  assert.equal(send(b,'send',a,'again').code,403);
});
test('local restarts preserve live conversations, withdrawal and expiry erase them',t=>{
  const dir=mkdtempSync(join(tmpdir(),'tryout-chat-')),file=join(dir,'state');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let time=1;
  const start=()=>call.bind(null,createNetwork({file,now:()=>time}));
  let send=start();
  function connect(){
    send(a,'publish');time+=500;send(b,'publish');
    send(a,'request',b);send(b,'accept',a);send(a,'send',b,'confidential');
  }
  connect();
  const raw=readFileSync(file,'utf8');
  assert.ok(!raw.includes(a)&&!raw.includes(b)&&!raw.includes('PRIVATE'));
  send=start();
  assert.equal(send(b,'list').data.relations[id(a)].messages[0].text,'confidential');
  send(a,'remove');
  assert.ok(!readFileSync(file,'utf8').includes('confidential'));
  assert.deepEqual(send(b,'list').data.relations,{});
  connect();time+=864e5-200;
  assert.deepEqual(send(b,'list').data.relations,{});
  assert.ok(send(b,'list').data.until>time);
  assert.ok(!readFileSync(file,'utf8').includes('confidential'));
});
test('a connection only exposes its own conversations, even when a friend has other contacts',()=>{
  const send=call.bind(null,createNetwork());
  for(const user of [a,b,c])send(user,'publish');
  send(a,'request',b);send(b,'accept',a);
  send(b,'request',c);send(c,'accept',b);send(c,'send',b,'private message');
  const view=send(a,'list').data;
  assert.deepEqual(Object.keys(view.relations),[id(b)]);
  assert.deepEqual(Object.keys(view).sort(),['cards','relations','until']);
  assert.doesNotMatch(JSON.stringify(view),/private message/);
  assert.equal(send(b,'list').data.relations[id(c)].messages[0].text,'private message');
});
