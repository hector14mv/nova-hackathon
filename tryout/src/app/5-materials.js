const materialReads=new WeakSet(),materialErrors=new WeakSet();
function materialPicker(c){
  if(!c.manual)return '';
  return `<div><label class="file">${t('addMaterials')}<input id="company-materials" type="file" multiple
    accept=".txt,.md,.csv,.tsv,.json,.sql,.js,.ts,.py,.pdf,.png,.jpg,.jpeg" ${materialReads.has(c)?'disabled':''}></label>
    <p class="hint">${t('materialLimits')}</p>
    ${materialErrors.has(c)?'<p role="alert">'+t('invalidMaterials')+'</p>':''}
    ${c.mats.map((m,i)=>'<div class="row"><span>'+esc(m.name)+'</span>'+btn('dropMaterial','removeMaterial','line',i)+'</div>').join('')}</div>`;
}
document.addEventListener('change',async e=>{
  if(e.target.id!=='company-materials')return;
  const c=C.res,files=Array.from(e.target.files);
  if(!c?.manual||!files.length||materialReads.has(c)||C.publishing)return;
  materialReads.add(c);materialErrors.delete(c);
  try{
    if(files.length+c.mats.length>8||files.reduce((n,f)=>n+f.size,0)>1048576)throw Error('Size');
    const incoming=await Promise.all(files.map(async f=>{
      const bytes=new Uint8Array(await f.arrayBuffer());
      return /\.(pdf|png|jpe?g)$/i.test(f.name)?{name:f.name,base64:materialBase64(bytes)}
        :{name:f.name,text:new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)};
    }));
    c.mats=draftMaterials([...c.mats,...incoming]);
  }catch{materialErrors.add(c)}
  finally{materialReads.delete(c);if(C.res===c)draw()}
});
