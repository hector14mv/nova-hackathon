import test from 'node:test';
import assert from 'node:assert/strict';
import { parseResume } from '../src/app/3-resume.js';

test('Spanish sections keep titles, companies, dates and short bios separate',()=>{
  const data=parseResume(`Noa Prieto
Analista de producto · Barcelona
noa@example.org
Perfil profesional
Analizo llamadas. Quiero aprender. No incluir esta frase.
Experiencia laboral
Analista de datos en prácticas | Vela CX | Feb 2026 – Jul 2026
• Clasifiqué 340 llamadas de soporte
Coordinadora en Club UPC | 2024 - 2025
Formación académica
Ingeniería de Telecomunicación
UPC
2023 – 2027
Habilidades: SQL, Excel • Figma, SQL
Idiomas: Español nativo, Inglés C1
Referencias
Contacto privado`);
  assert.equal(data.title,'Analista de producto · Barcelona');
  assert.equal(data.bio,'Analizo llamadas. Quiero aprender.');
  assert.deepEqual(data.experience[0],{title:'Analista de datos en prácticas',org:'Vela CX',period:'Feb 2026 – Jul 2026',detail:'Clasifiqué 340 llamadas de soporte'});
  assert.equal(data.experience[1].org,'Club UPC');
  assert.equal(data.education[0].org,'UPC');
  assert.deepEqual(data.skills,['SQL','Excel','Figma']);
  assert.deepEqual(data.languages,['Español nativo','Inglés C1']);
  assert.doesNotMatch(JSON.stringify(data),/privado|example/);
});

test('English markdown, multiline positions and date-first records',()=>{
  const data=parseResume(`Jane Doe
## Work experience
March 2023 – Present
Engineer | Studio
- Built a checkout flow
Data Analyst
Widgets Ltd
04/2020 - 12/2022
Education
MSc | UCL | 2019 – 2020
Technical skills: TypeScript; SQL
Projects
Unrelated project`);
  assert.equal(data.bio,'');
  assert.equal(data.experience.length,2);
  assert.equal(data.experience[0].org,'Studio');
  assert.equal(data.experience[0].detail,'Built a checkout flow');
  assert.equal(data.experience[1].org,'Widgets Ltd');
  assert.equal(data.education[0].title,'MSc');
  assert.deepEqual(data.skills,['TypeScript','SQL']);
});

test('unstructured documents never become About, nor do contact details',()=>{
  assert.equal(parseResume('Jane Doe. I wrote software for my university with Python.').bio,'');
  const data=parseResume('Summary\n+34 666 444 222\ncv@example.org\n'+('Long summary '.repeat(30)));
  assert.ok(data.bio.length<=240);
  assert.doesNotMatch(data.bio,/@|666/);
});
