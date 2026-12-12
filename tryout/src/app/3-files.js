// Reading uploaded files, and the word lists used when Claude is not available.
const WORDS={sql:/\bsql\b|bases? de datos|database/i,research:/entrevist|usuari|research|interview/i,mobility:/movilidad|\bbicis?\b|bicicleta|transporte|mobility|bikes?\b|transport/i,python:/python|pandas/i,ui:/interfa|figma|\bui\b|pantallas|diseñ|design/i,access:/accesib|accessib/i,copy:/escrib|redac|writing|copywrit/i,api:/\bapis?\b|backend|node|typescript/i,testing:/\btests?\b|pruebas|testing/i,ads:/campañ|anuncios|campaign|\bads\b|marketing/i,analytics:/análisis|analis|métricas|analy|metrics|excel/i,education:/educaci|profes|idiomas|teach|educat|language/i,health:/salud|sanidad|clínic|health|hospital/i,food:/comida|cocina|aliment|food|restaur/i,experiments:/experiment|a\/b/i,ai:/\bia\b|\bai\b|inteligencia artificial|llm|agentes?\b/i,voice:/\bvoz\b|voice|llamadas/i,sales:/ventas|comercial|sales/i};
const AREA={product:['research','experiments'],data:['sql','python','analytics'],design:['ui','access'],eng:['api','testing'],growth:['ads','copy'],sales:['sales']};
/* files */
const lib=src=>new Promise((ok,ko)=>{if($(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=ko;document.head.append(s)});
const CDN='https://cdnjs.cloudflare.com/ajax/libs/';
async function readFile(f){if(f.size>8e6)throw Error('size');const n=f.name.toLowerCase();let x='';
if(n.endsWith('.pdf')){await lib(CDN+'pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc=CDN+'pdf.js/3.11.174/pdf.worker.min.js';const d=await pdfjsLib.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;for(let i=1;i<=Math.min(d.numPages,8);i++){const c=await(await d.getPage(i)).getTextContent();x+=c.items.map(k=>k.str+(k.hasEOL?'\n':'')).join('')+'\n'}}
else if(n.endsWith('.docx')){await lib(CDN+'mammoth/1.8.0/mammoth.browser.min.js');x=(await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value}
else if(/\.(txt|md|markdown|rtf)$/.test(n)||f.type.startsWith('text/'))x=await f.text();
x=x.replace(/\n{3,}/g,'\n\n').trim();if(x.length<20)throw Error('empty');return x.slice(0,9000)}
