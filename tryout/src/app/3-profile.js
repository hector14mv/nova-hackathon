// Look only at the header. If the name is ambiguous, leave it for the user.
export function cvDisplayName(text){
  const lines=String(text||'').normalize('NFC').slice(0,1200).split(/[\r\n]+/)
    .map(line=>line.replace(/^[\s#*•]+/,'').replace(/\*+/g,'').trim()).filter(Boolean).slice(0,9);
  const label=/^(?:nombre(?: y apellidos| completo)?|full name|name)\s*[:：-]\s*/i;
  const heading=/^(?:curr[ií]culum(?: vitae)?|cv|résumé|resume)\b[\s:–—-]*/i;
  const reserved=/\b(?:curriculum|vitae|resume|cv|contacto?|personal|datos|experiencia|experience|summary|perfil|profile|education|formación|portfolio|skills|about|sobre|linkedin|github|email|tel|software|ingenier[oa]|engineer|developer|desarrollador[a]?|senior|junior|lead|data|analyst|analista|product|producto|manager|sales|marketing|design|designer|founder|founding|consultant|consultor[a]?|ventas|business|direc(?:tor|tora)|director|digital|full|stack|frontend|backend|proyectos|projects|universidad|university)\b/i;
  const clean=line=>line.replace(heading,'').replace(label,'').split(/\s*[|·•—–]\s*|\s+-\s+|\t|\s{2,}(?=\S+@)|\s+\S+@\S+|\s+(?:https?:\/\/|www\.|\+?\d{3})|\.\s+(?=\p{Lu}\p{Ll}{2})/u)[0].replace(/\s+/g,' ').trim();
  const part=/^\p{L}[\p{L}\p{M}'’-]*\.?$/u;
  function plausible(name,explicit=false){
    if(!name||name.length>64||reserved.test(name))return false;
    const words=name.split(' ');
    return words.length>=(explicit?1:2)&&words.length<=7&&words.every(w=>part.test(w))&&
      (explicit||words.filter(w=>/^\p{Lu}/u.test(w)).length>=2);
  }
  for(const line of lines)if(label.test(line)&&plausible(clean(line),true))return clean(line);
  const header=lines.map(clean).filter(Boolean).slice(0,3);
  for(const [i,name] of header.entries()){
    if(plausible(name))return name;
    if(i===0&&part.test(name)&&part.test(header[1]||'')&&plausible(name+' '+header[1]))return name+' '+header[1];
    if(/^(?:experiencia|experience|education|formación|projects|proyectos|skills)\b/i.test(name))break;
  }
  return '';
}

export function githubHandle(value){
  const input=String(value??'').trim();
  if(!input)return '';
  const match=input.match(/^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/|@)?([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/?(?:[?#].*)?$/i);
  return match&&!match[1].includes('--')?match[1]:null;
}
