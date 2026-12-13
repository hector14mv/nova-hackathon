// Reading uploaded files, and the word lists used when Claude is not available.
export const WORDS={sql:/\bsql\b|bases? de datos|database/i,research:/entrevist|usuari|research|interview/i,mobility:/movilidad|\bbicis?\b|bicicleta|transporte|mobility|bikes?\b|transport/i,python:/python|pandas/i,ui:/interfa|figma|\bui\b|pantallas|diseñ|design/i,access:/accesib|accessib/i,copy:/escrib|redac|writing|copywrit/i,api:/\bapis?\b|backend|node|typescript|javascript|developer|software engineer|front[ -]?end|full[ -]?stack|react\b|desarrollador|ingenier[oa] de software|programador/i,testing:/\btests?\b|pruebas|testing|pytest|jest/i,ads:/campañ|anuncios|campaign|\bads\b|marketing|growth|adquisici[oó]n/i,analytics:/anal[ií]tica|análisis|analis|data scientist|ciencia de datos|métricas|analy|metrics|excel|tableau|power bi|bigquery/i,education:/educaci|profes|idiomas|teach|educat|language/i,health:/salud|sanidad|clínic|health|hospital/i,food:/comida|cocina|aliment|food|restaur/i,experiments:/experiment|a\/b/i,ai:/\bia\b|\bai\b|inteligencia artificial|llm|agentes?\b/i,voice:/\bvoz\b|voice|llamadas/i,sales:/ventas|comercial|sales|account executive|pipeline|prospecci|crm|salesforce|\bgtm\b|go.to.market|\bsdr\b|\bbdr\b|account manager|business development/i};
const AREA={product:['research','experiments'],data:['sql','python','analytics'],design:['ui','access'],eng:['api','testing','python'],growth:['ads','copy'],sales:['sales']};
/* files */
const rehearsalDocs=/*DEMO_DOCUMENTS*/{};
const bundledPDF=tag=>Uint8Array.from(atob(rehearsalDocs[tag]),v=>v.charCodeAt(0));
async function matchesCV(file){
  // The text cache belongs only to this exact bundled PDF, regardless of its filename.
  const source=bundledPDF('cv');
  if(file.size!==source.length)return false;
  const bytes=new Uint8Array(await file.arrayBuffer());
  return source.every((b,i)=>b===bytes[i]);
}
const documentReaders=/*DOCUMENT_READERS*/{};
const readerUrls=new Map();
async function readerUrl(key){
  if(!readerUrls.has(key)){
    const bytes=Uint8Array.from(atob(documentReaders[key]),c=>c.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const source=await new Response(stream).arrayBuffer();
    readerUrls.set(key,URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
  }
  return readerUrls.get(key);
}
async function readFile(f){
  if(f.size>8e6)throw Error('size');
  const n=f.name.toLowerCase();
  let x='';
  if(n.endsWith('.pdf')){
    if(await matchesCV(f))return rehearsalDocs.text.trim();
    const pdf=await import(await readerUrl('pdf'));
    pdf.GlobalWorkerOptions.workerSrc=await readerUrl('worker');
    const task=pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false});
    try{
      const doc=await task.promise;
      for(let i=1;i<=Math.min(doc.numPages,8);i++){
        const content=await(await doc.getPage(i)).getTextContent();
        x+=content.items.map(k=>k.str+(k.hasEOL?'\n':'')).join('')+'\n';
      }
    }finally{await task.destroy()}
  }else if(n.endsWith('.docx')){
    await import(await readerUrl('docx'));
    x=(await window.mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value;
  }else if(/\.(txt|md|markdown|rtf)$/.test(n)||f.type.startsWith('text/'))x=await f.text();
  x=x.replace(/\n{3,}/g,'\n\n').trim();
  if(x.length<20)throw Error('empty');
  return x.slice(0,9000);
}
