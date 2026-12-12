// The matching function only accepts public interests. No application or CV input.
const hobbies=['hRun','hHike','hFilm','hMusic','hCooking','hClimb','hPhoto','hGames','hBooks','hTravel','hPadel','hArt'];
const community=[
  ['Alba León','Product designer','Barcelona',['design','product','other'],['hArt','hFilm','hClimb','hPhoto']],
  ['Leo Torres','Founding engineer','Madrid',['eng','data','product'],['hGames','hRun','hMusic','hHike']],
  ['Inés Gil','Growth lead','Valencia',['sales','growth'],['hPadel','hTravel','hMusic','hCooking']],
  ['Rui Vidal','Data scientist','Barcelona',['data','eng'],['hBooks','hFilm','hCooking','hTravel']],
  ['Clara Ríos','Product manager','Madrid',['product','sales','other'],['hHike','hBooks','hRun','hPadel']],
  ['Álex Roca','Brand designer','Bilbao',['growth','design'],['hGames','hClimb','hArt','hPhoto']]
].map(([name,job,city,areas,hobbies],i)=>({id:'demo'+i,name,headline:job+' · '+city,areas,hobbies,sample:true}));
let onlineCards=[],networkError=false;
const normHandle=(kind,value)=>{
  let v=String(value||'').trim();
  if(!v)return '';
  if(kind==='github')return githubHandle(v);
  if(kind==='x'){
    v=v.replace(/^(https?:\/\/)?(www\.)?(x\.com|twitter\.com)\//i,'').replace(/^@/,'').replace(/\/?([?#].*)?$/,'');
    return /^[a-z0-9_]{1,15}$/i.test(v)?v:null;
  }
  v=v.replace(/^(https?:\/\/)?([a-z]+\.)?linkedin\.com\/in\//i,'').replace(/\/?([?#].*)?$/,'');
  return /^[a-z0-9][a-z0-9_-]{0,99}$/i.test(v)?v:null;
};
function publicCard(data){
  return {name:String(data.name||'').trim().slice(0,64),headline:String(data.headline||'').trim().slice(0,100),
    areas:TYPES.filter(k=>arr(data.areas).includes(k)),hobbies:hobbies.filter(k=>arr(data.hobbies).includes(k)),
    github:githubHandle(data.github),x:normHandle('x',data.x),linkedin:normHandle('linkedin',data.linkedin)};
}
function connections(card){
  return [...onlineCards,...community].map(person=>{
    const same=person.areas.filter(k=>card.areas.includes(k)),fun=person.hobbies.filter(k=>card.hobbies.includes(k));
    return {person,shared:[...same,...fun],score:same.length+fun.length+(same.length&&fun.length?1:0)};
  }).filter(m=>m.score>0).sort((a,b)=>b.score-a.score);
}
async function syncCards(action,profile){
  me.contactToken??=crypto.randomUUID();keepMe();
  try{
    const response=await fetch('/api/network',{method:'POST',headers:{'content-type':'application/json'},
      signal:AbortSignal.timeout(8000),body:JSON.stringify({action,token:me.contactToken,profile:profile&&publicCard(profile)})});
    if(!response.ok)throw Error('Network');
    const data=await response.json();
    onlineCards=arr(data.cards).filter(x=>/^[a-f0-9]{64}$/.test(x.id)).map(x=>({...publicCard(x),id:x.id}));
    networkError=false;return true;
  }catch{networkError=true;return false}
}
function socialIcons(card){
  const paths={github:'M9 22v-3c-3.5 1-4-1.5-4-1.5-.5-1.5-1.5-2-1.5-2M15 22v-3.5c0-1-.3-1.7-.9-2.2 3.2-.4 6.4-1.6 6.4-7a5.3 5.3 0 0 0-1.4-3.7c.2-.5.5-1.8-.1-3.6 0 0-1.4-.4-4.1 1.4a15 15 0 0 0-5.8 0C6.4 1.6 5 2 5 2c-.6 1.8-.3 3.1-.1 3.6a5.3 5.3 0 0 0-1.4 3.7c0 5.4 3.2 6.6 6.4 7-.6.5-.9 1.2-.9 2.2V22',x:'M3 3h5l13 18h-5z M3 21l7.5-8M14 10l7-7',linkedin:'M5 10v10M5 5h.01M10 10v10m0-5a5 5 0 0 1 10 0v5'};
  return ['x','linkedin','github'].map(k=>{
    const h=normHandle(k,card[k]);if(!h)return '';
    const label={x:'X',linkedin:'LinkedIn',github:'GitHub'}[k];
    const base={x:'https://x.com/',linkedin:'https://www.linkedin.com/in/',github:'https://github.com/'}[k];
    return `<a class="socialIcon" aria-label="${label} · ${esc(h)}" title="${label} · ${esc(h)}" href="${base}${encodeURIComponent(h)}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg></a>`;
  }).join('');
}
function memberCard(card,shared=null){
  const tags=shared||[...card.areas,...card.hobbies];
  const initials=card.name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
  return `<article class="memberPanel">
    <div class="memberTop"><span class="portrait">${esc(initials)}</span><div><h2>${esc(card.name)}</h2>
    <p>${esc(card.headline)}</p></div><div class="row">${socialIcons(card)}</div></div>
    ${shared?`<b>${t('sharedTopics')}</b>`:''}<div class="skills">${tags.map(k=>`<span>${t(k)}</span>`).join('')}</div>
    ${shared?`<div class="row"><button data-a="bookmark" data-v="${esc(card.id)}" class="line" ${press(me.cof[card.id])}>${t(me.cof[card.id]?'savedPerson':'savePerson')}</button>${card.sample?`<small>${t('demoMember')}</small>`:''}</div>`:''}
  </article>`;
}
function networkView(){
  if(!me.registered)return top(t('peopleForYou'),t('profileEmpty'),btn('register','joinTryout','go'));
  const list=connections(me.card).filter(x=>!U.saved||me.cof[x.person.id]);
  return top(t('peopleForYou'),t('peopleWhy'),btn('editCard','changeCard','line'))+
    `<p class="hint">${t('directoryNotice')}</p><div class="row communityTools">${btn('saved',U.saved?'showEveryone':'onlySaved','line')}${btn('refreshPeople','networkRefresh','line')}</div>
      ${networkError?`<p class="note">${t('networkFail')}</p>`:''}
      <div class="memberGrid">${list.map(x=>memberCard(x.person,x.shared)).join('')||t('networkEmpty')}</div>`;
}
function cardSummary(){
  if(!me.registered)return top(t('profileEmpty'),'',btn('register','joinTryout','go'));
  return `<div class="profileStrip">${memberCard(me.card)}<div class="form"><b>${t(me.sharedUntil>Date.now()?'profileShared':'profilePrivate')}</b>
    <p class="hint">${t('neverShow')}</p><div class="row">${btn('editCard','changeCard','line')}${statusControl('me',me.id)}</div></div></div>`;
}
