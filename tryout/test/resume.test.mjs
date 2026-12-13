import test from 'node:test';
import assert from 'node:assert/strict';
import { parseResume, pdfText, resumeBlocks } from '../src/app/3-resume.js';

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

// An invented résumé with the layout of many designed templates: spaced headings, dates on the right, labels in capitals.
const designed=`Marta Olmo
Data Engineer
Valencia · marta@example.org
P E R F I L
Construyo tuberías de datos para equipos pequeños (2019–2026), donde cuido la calidad.
E X P E R I E N C I A
Ingeniera de datos independiente · Autónoma\tfeb 2025 – actualidad
Dos clientes en producción.
Marea PRODUCTO PROPIO · PRE-LANZAMIENTO\tmar 2025 – actualidad
Fundadora. Una aplicación que avisa a los clubes de vela de los cambios de viento y reparte las embarcaciones de cada salida · Python, dbt
• Revisé 16 temporadas (2008–2025) de registros del puerto y limpié las filas repetidas antes de cargar los datos en el almacén nuevo.
Analista · Puerto Azul (cliente: Velas Norte)\tene 2019 – feb 2025
Cuadros de mando para dirección.
A D E M Á S
Voluntaria en un club de vela.
C O M P E T E N C I A S
Datos\tSQL, Python (pandas,
\tpytest), dbt
Producto y
nube
\tAWS, Git
F O R M A C I Ó N E I D I O M A S
Formación\tGrado en Estadística · Universidad Inventada, 2014–2018
Escuela del Mar · programación
Idiomas\tEspañol (nativo) · Inglés (C1)`;

test('designed résumés with spaced headings read like the simple ones',()=>{
  const data=parseResume(designed);
  assert.equal(data.title,'Data Engineer');
  assert.match(data.bio,/^Construyo tuberías/);
  assert.deepEqual(data.experience.map(x=>[x.title,x.org,x.period]),[
    ['Ingeniera de datos independiente','Autónoma','feb 2025 – actualidad'],
    ['Marea','Producto propio · pre-lanzamiento','mar 2025 – actualidad'],
    ['Analista','Puerto Azul (cliente: Velas Norte)','ene 2019 – feb 2025']]);
  assert.match(data.experience[1].detail,/Python, dbt\nRevisé 16 temporadas/,'a range inside a sentence is not a new role');
  assert.deepEqual(data.education.map(x=>[x.title,x.org,x.period]),[
    ['Grado en Estadística','Universidad Inventada','2014–2018'],['Escuela del Mar','programación','']]);
  assert.deepEqual(data.skills,['SQL','Python (pandas, pytest)','dbt','AWS','Git']);
  assert.deepEqual(data.languages,['Español (nativo)','Inglés (C1)']);
  assert.doesNotMatch(JSON.stringify(data),/Voluntaria|example/);
});

test('long entries end at a sentence, never in the middle of a word',()=>{
  const line='Diseñé y mantuve un sistema de avisos para los clubes de vela de toda la costa durante varios años seguidos.';
  const {detail}=parseResume('Experiencia\nAnalista · Marea 2019 – 2021\n'+(line+'\n').repeat(9)).experience[0];
  assert.ok(detail.length<=420&&detail.length>200);
  assert.ok(detail.endsWith('seguidos.'));
});

test('PDF lines keep the right-hand dates and the label column apart',()=>{
  const item=(str,x,y,width,hasEOL=false)=>({str,width,height:9,hasEOL,transform:[9,0,0,9,x,y]});
  const text=pdfText([item('Analista · Marea',40,700,90),item(' ',130,700,300),item('2019 – 2021',480,700,60),
    item('Cuadros de mando',40,688,90),item('Segunda frase',53,676,80),
    item('Datos',40,650,30),item('SQL, dbt,',130,650,50),item('Git',130,638,20,true)]);
  assert.equal(text,'Analista · Marea\t2019 – 2021\nCuadros de mando\n• Segunda frase\nDatos\tSQL, dbt,\n\tGit\n');
});

test('a résumé without recognisable roles is still shown as headings and paragraphs',()=>{
  const blocks=resumeBlocks('P E R F I L\nUna línea larga que el documento original partió en dos porque no cabía en\nla misma fila.\n\nOtra idea');
  assert.deepEqual(blocks,[{heading:'PERFIL'},{text:'Una línea larga que el documento original partió en dos porque no cabía en la misma fila.'},{text:'Otra idea'}]);
});
