import test from 'node:test';
import assert from 'node:assert/strict';
import { draftProject, projectContent, projectLink, readProjects, selectedProjects } from '../src/app/3-portfolio.js';

const project={kind:'software',title:'Build a tool',summary:'Work I want to show',decision:'Use a queue'};
const privateFields={name:'PRIVATE',msgs:['PRIVATE'],cv:'PRIVATE',marks:'PRIVATE',qa:['PRIVATE'],file:'PRIVATE',
  vids:['PRIVATE'],role:'PRIVATE',why:'PRIVATE',at:34,st:2,author:'PRIVATE',link:'https://example.com/PRIVATE'};

test('a project starts with editable work, without copying attachments or the original URL',()=>{
  const result=draftProject({...project,...privateFields});
  assert.deepEqual(result,{...project,color:'gold',learning:'',link:''});
  result.summary='A new story';
  assert.equal(project.summary,'Work I want to show');
});

test('read only entries for the active local profile, reject malformed and duplicate records',()=>{
  const record={owner:'mine',projects:[null,{sid:'role-mine',project},{sid:'role-mine',project},{sid:'other-mine',project:{}},
    {sid:'role-yours',project},{sid:'role-mine-more',project}]};
  assert.deepEqual(readProjects(record,'yours'),[]);
  assert.deepEqual(readProjects(null,'mine'),[]);
  assert.deepEqual(readProjects(record,'mine'),[{sid:'role-mine',project:draftProject(project)}]);
});

test('exports are opt-in and strip internal references and non-project fields',()=>{
  const rows=[{sid:'private-id',project:{...project,...privateFields,link:'https://example.org/',learning:'Iterate'}},
    {sid:'other-id',project:{...project,title:'DO NOT EXPORT'}}];
  assert.deepEqual(selectedProjects(rows,[]),[]);
  assert.deepEqual(selectedProjects(rows,['private-id']),[{...project,link:'https://example.org/',learning:'Iterate',color:'gold'}]);
});

test('unsafe links and unrecognised covers never reach a portfolio preview or export',()=>{
  for(const value of ['javascript:alert(0)','http://example.org','data:text/plain,x','https://someone:password@example.org','//example.org',null,{}])
    assert.equal(projectLink(value),'');
  assert.equal(projectLink('https://example.org/work samples'),'https://example.org/work%20samples');
  const clean=projectContent({kind:'__proto__',color:'" onload="bad',title:'x'.repeat(999),summary:{}});
  assert.equal(clean.color,'mint');
  assert.equal(clean.kind,'research');
  assert.equal(clean.title.length,140);
  assert.equal(clean.summary,'');
});
