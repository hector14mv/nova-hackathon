import test from 'node:test';
import assert from 'node:assert/strict';
import {cvDisplayName,githubHandle} from '../src/app/3-profile.js';

test('CV header names support accents, labels, compound surnames and extracted line breaks',()=>{
  for(const [cv,name] of [
    ['Currículum vitae\nMaría José de la Peña | Madrid\nProduct Manager','María José de la Peña'],
    ['Software Engineer\nNombre y apellidos: Luis O’Neill Pérez\nEmail: demo@example.org','Luis O’Neill Pérez'],
    ['CV — Ana-María López\nDatos de contacto','Ana-María López'],
    ['Full name: Jordan Lee\nSenior Product Manager','Jordan Lee'],
    ['Noa Prieto. Estudio Telecomunicaciones en Barcelona.','Noa Prieto'],
    ['Daniel\nGARCÍA\nData Analyst','Daniel GARCÍA'],
    ['# Eva Alonso eva@example.org\nUX Designer','Eva Alonso']
  ])assert.equal(cvDisplayName(cv),name);
});

test('missing names stay empty rather than using a job title or contact details',()=>{
  for(const cv of ['','Senior Software Engineer\nMadrid\nhello@example.org','Product Manager SQL analytics','Experiencia\nLaura García\nMadrid','CV\nDatos personales\n+34 123 456 789'])assert.equal(cvDisplayName(cv),'');
});

test('GitHub accepts handles or profile links and rejects repository and foreign links',()=>{
  for(const value of ['demo-user','@demo-user','github.com/demo-user','https://github.com/demo-user/?tab=repositories'])assert.equal(githubHandle(value),'demo-user');
  assert.equal(githubHandle(''),'');
  for(const value of ['https://example.org/demo','https://github.com/demo/repo','https://github.com.example.org/user','-foo','foo--bar','a'.repeat(40)])assert.equal(githubHandle(value),null);
});
