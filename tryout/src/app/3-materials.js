// Shared by the local MCP server and the browser. Never resolve client filesystem paths.
export function draftMaterials(files=[]){
  if(!Array.isArray(files)||files.length>8)throw Error('Use up to eight materials');
  const seen=new Set(['brief.txt']);
  let size=0;
  return files.map(f=>{
    const {name,text,base64}=f||{};
    if(typeof name!=='string'||!/^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,70}\.(txt|md|csv|json|tsv|sql|py|js|ts|pdf|png|jpe?g)$/iu.test(name)||
       name.includes('..')||seen.has(name.normalize().toLowerCase()))throw Error('Invalid or duplicate material name');
    seen.add(name.normalize().toLowerCase());
    const ext=name.split('.').pop().toLowerCase();
    const prefix={pdf:'%PDF-',png:'\x89PNG\r\n\x1a\n',jpg:'\xff\xd8\xff',jpeg:'\xff\xd8\xff'}[ext];
    if(prefix){
      if(text!==undefined||typeof base64!=='string'||base64.length>1400000)throw Error('Expected base64');
      const raw=atob(base64);
      if(!raw.startsWith(prefix)||btoa(raw)!==base64)throw Error('Invalid file');
      size+=raw.length;
    }else{
      if(base64!==undefined||typeof text!=='string'||!text.trim()||text.includes('\0'))throw Error('Expected non-empty text');
      size+=new TextEncoder().encode(text).length;
      if(ext==='json')JSON.parse(text);
    }
    if(size>1048576)throw Error('Materials exceed 1 MiB');
    return {kind:'doc',name,...(prefix?{base64}:{text}),verbatim:true};
  });
}
export function materialBase64(bytes){
  let binary='';
  for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(binary);
}
