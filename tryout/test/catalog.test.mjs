import test from 'node:test';
import assert from 'node:assert/strict';
import { candidateFiles,TYPES,TAG } from '../src/engine.js';
import { startupRoles } from '../src/app/1-startups.js';
import { startupWork, startupFields } from '../src/app/1-startup-work.js';
import { matchRole } from '../src/app/3-match.js';

test('startup snapshots include distinct bilingual briefs, working submission kits and original links',()=>{
  assert.ok(startupRoles.length>=18);
  assert.ok(new Set(startupRoles.map(c=>c.co)).size>=9);
  for(const key of ['id','src','title','task']){
    assert.equal(new Set(startupRoles.map(c=>c[key].en||c[key])).size,startupRoles.length);
  }
  for(const c of startupRoles){
    assert.ok(TYPES.includes(c.type)&&c.tags.every(k=>TAG[k]));
    assert.ok(c.src.startsWith(c.site+'/')&&c.site.startsWith('https://'));
    for(const lang of ['es','en']){
      const kit=candidateFiles(c,lang);
      assert.equal(startupWork[c.id].length,3);
      assert.ok(startupWork[c.id].every(x=>x[lang]));
      if(c.kind==='software')assert.ok(startupFields[c.id].codeSteps[lang]);
      if(['campaign','pitchSales'].includes(c.kind))assert.ok(startupFields[c.id].gtmMetric[lang]);
      assert.ok(kit.some(f=>f.path.endsWith('/brief.txt')&&f.text.trim().length>40));
      assert.ok(kit.some(f=>f.text.includes(c.src)));
      for(const field of [c.task,c.title,c.summary,c.about,c.deliver,...c.qs,...c.look])assert.ok(field[lang].trim());
    }
  }
});
test('different CVs get explainable recommendations prioritising their chosen fields',()=>{
  for(const [area,tags] of [['sales',['sales','copy']],['eng',['api','testing']],['design',['ui','access']],['data',['analytics','sql']]]){
    const matches=startupRoles.map(c=>matchRole(c,{areas:[area],tags,hours:2})).sort((a,b)=>b.s-a.s);
    assert.equal(matches[0].c.type,area);
    assert.ok(matches[0].ar&&matches[0].tags.length);
  }
  const engineer=startupRoles.find(c=>c.type==='eng');
  assert.equal(matchRole(engineer,{areas:['sales'],tags:['ai'],hours:3}).s,0);
});

test('skill coverage counts distinct canonical tags and stays separate from ranking',()=>{
  const profile={areas:['eng'],hours:1,tags:['AI','IA','SQL','api']};
  const role={type:'eng',hours:2,tags:['ai','IA','sql','Testing','']};
  const result=matchRole(role,profile);
  assert.equal(result.percent,67);
  assert.deepEqual(result.tags,['ai','sql']);
  assert.deepEqual(result.missing,['testing']);
  assert.equal(matchRole({...role,hours:1},{...profile,areas:[]}).percent,67);
  assert.equal(matchRole({...role,tags:['AI','SQL']},profile).percent,100);
  assert.equal(matchRole({...role,tags:['voz']},profile).percent,0);
  assert.equal(matchRole({...role,tags:[]},profile).percent,null);
  assert.equal(matchRole(role,{...profile,tags:[]}).percent,null);
  for(const c of startupRoles)assert.ok(Number.isInteger(matchRole(c,profile).percent));
});
