// Puts engine, examples and page into one HTML file: public/index.html (web) is also the Claude artifact.
import { gzipSync } from 'node:zlib';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync(new URL('src/' + f, import.meta.url), 'utf8');
const inline = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '').replace(/<\/script/gi, '<\\/script');
const people = readFileSync(new URL('src/people.jpg',import.meta.url)).toString('base64');
const mediaRoot = new URL('src/case-media/',import.meta.url);
const caseClips=Object.fromEntries(readdirSync(mediaRoot).filter(f=>/^[a-z]+-(en|es)\.mp4$/.test(f)).sort().map(f=>
  [f.slice(0,-4),readFileSync(new URL(f,mediaRoot)).toString('base64')]
));
const logoRoot = new URL('src/logos/',import.meta.url);
const logos = Object.fromEntries(readdirSync(logoRoot).filter(f => /^[a-z0-9]+\.png$/.test(f)).sort().map(f =>
  [f.slice(0,-4), 'data:image/png;base64,' + readFileSync(new URL(f,logoRoot)).toString('base64')]
));
// Keep reader code inert until a candidate selects a file, even in the offline kit.
const vendor=path=>readFileSync(new URL('node_modules/'+path,import.meta.url));
const reader=path=>gzipSync(vendor(path)).toString('base64');
const readers={
  pdf:reader('pdfjs-dist/build/pdf.min.mjs'),
  worker:reader('pdfjs-dist/build/pdf.worker.min.mjs'),
  docx:reader('mammoth/mammoth.browser.min.js'),
  licenses:['pdfjs-dist','mammoth'].map(name=>name+'\n'+vendor(name+'/LICENSE').toString())
};
const demoPDF=name=>readFileSync(new URL('src/demo/'+name+'.pdf',import.meta.url)).toString('base64');
const documents={cv:demoPDF('CV-Lucia-Vega'),prosperes:demoPDF('Decision-Prosper-es'),prosperen:demoPDF('Decision-Prosper-en'),text:read('demo/CV-Lucia-Vega.txt')};
const workspace = [read('workspace.css'), read('portfolio.css'), read('completed.css'), read('demo.css'), read('brand.css')].join('\n').replace('/*PORTRAITS*/', () => `url("data:image/jpeg;base64,${people}")`);
let page = read('page.html').replace('/*WORKSPACE*/', () => workspace).replace('/*VOICE*/', () => read('interviews.json'))
  .replace('/*PORTFOLIO_PAPER*/', () => read('portfolio-paper.css'));
for (const name of ['court','desk']) {
  const photo = readFileSync(new URL('src/brand/' + name + '.jpg',import.meta.url));
  page = page.replace('/*' + name + '*/', () => `url("data:image/jpeg;base64,${photo.toString('base64')}")`);
}
const app = readdirSync(new URL('src/app/', import.meta.url)).filter(f => f.endsWith('.js')).sort().map(f => 'app/' + f);
for (const [mark, fs] of [['/*ENGINE*/', ['engine.js']], ['/*EXAMPLES*/', ['examples.js']], ['/*APP*/', app]]) { if (page.split(mark).length !== 2) throw Error('missing ' + mark); page = page.replace(mark, () => fs.map(f => inline(read(f))).join('\n')); }
page = page.replace('/*DOCUMENT_READERS*/{}',()=>JSON.stringify(readers).replaceAll('<','\\u003c'));
page = page.replace('/*DEMO_DOCUMENTS*/{}',()=>JSON.stringify(documents));
page = page.replace('/*CASE_MEDIA*/{}',()=>JSON.stringify(caseClips));
page = page.replace('/*EMPLOYER_LOGOS*/{}', () => JSON.stringify(logos));
mkdirSync(new URL('public/', import.meta.url), { recursive: true });
writeFileSync(new URL('public/index.html', import.meta.url), page);
console.log('public/index.html', page.length);
