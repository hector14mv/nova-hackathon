import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { completedCases } from '../src/app/3-completed.js';
import { SROLES } from '../src/app/2-data.js';
import { cvDisplayName } from '../src/app/3-profile.js';
import { parseResume } from '../src/app/3-resume.js';
import { startupWork } from '../src/app/1-startup-work.js';

const sample=completedCases.find(c=>c.key==='activation');
const job=SROLES.find(c=>c.id===sample.role&&!c.off);
const read=name=>readFileSync(new URL('../src/demo/'+name,import.meta.url));

test('the offline résumé supplies the name, career and skills for the portfolio case',()=>{
  const text=read('CV-Lucia-Vega.txt').toString();
  const cv=parseResume(text);
  assert.equal(cvDisplayName(text),'Lucía Vega');
  assert.equal(job.co,'Labhouse');
  assert.equal(cv.title,job.role);
  assert.deepEqual(cv.experience.map(e=>e.org),['Luma Diario','Faro Lectura']);
  assert.ok(cv.skills.includes('SQL'));
  assert.equal(cv.education.length,1);
  assert.doesNotMatch(cv.bio,/EXPERIENCIA|@/);
  for(const name of ['CV-Lucia-Vega.pdf','Decision-Lucia-Vega.pdf','Guion-5-minutos.pdf']){
    assert.equal(read(name).subarray(0,5).toString(),'%PDF-');
  }
});

test('both portfolio languages use the same experiment and acquisition caveat as the written brief',()=>{
  assert.equal(job.hours,2);
  assert.equal(job.days,7);
  assert.equal(job.qs.length,1);
  for(const lang of ['es','en']){
    const rows=sample.content[lang].trim().split('\n').slice(1).map(row=>row.split(',').slice(1).map(Number));
    assert.deepEqual(rows,[[1000,240,38],[1000,290,36]]);
    const brief=job.mats[0].text[lang];
    for(const n of [240,290,38,36,65])assert.match(brief,new RegExp('\\b'+n+'\\b'));
    assert.match(startupWork[job.id][2][lang],/65 ?%/);
  }
});

test('the prepared Prosper AI draft uses the clinic pilot and both localized memos',()=>{
  const role=SROLES.find(c=>c.id==='bcn');
  assert.equal(role.co,'Prosper AI');
  assert.equal(role.role,'AI Product Manager');
  assert.match(role.mats[1].text,/follow_up,sms,200,32,8\nfollow_up,voice,200,18,16/);
  for(const name of ['Decision-Prosper-es.pdf','Decision-Prosper-en.pdf','Guion-Prosper.pdf']){
    assert.equal(read(name).subarray(0,5).toString(),'%PDF-');
  }
});
