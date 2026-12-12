// Produce the four portable files without bundling the team's local settings or recordings.
import '../build.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { zip } from '../src/engine.js';

const root=new URL('../',import.meta.url);
const out=new URL('demo/',root);
const read=name=>readFileSync(new URL(name,root));
const html=read('public/index.html').toString('utf8')
  .replace('<html lang="es">','<html lang="es" data-guided>')
  .replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com\/[^"]*">/,'');
if(!html.includes('data-guided>'))throw Error('Missing guided demo entry');
const pack=[
  {path:'Tryout.html',text:html},
  ...['Guion-5-minutos.pdf','CV-Lucia-Vega.pdf','Decision-Lucia-Vega.pdf'].map(path=>({path,bytes:read('src/demo/'+path)}))
];
mkdirSync(out,{recursive:true});
for(const f of pack)writeFileSync(new URL(f.path,out),f.bytes??f.text);
writeFileSync(new URL('Tryout-demo.zip',out),zip(pack.map(f=>({...f,path:'Tryout/'+f.path}))));
console.log('Open demo/Tryout.html to rehearse. Share demo/Tryout-demo.zip to present offline.');
