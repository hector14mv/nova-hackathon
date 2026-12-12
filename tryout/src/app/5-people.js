// The matching function only accepts public interests. No application or CV input.
const hobbies=['hRun','hHike','hFilm','hMusic','hCooking','hClimb','hPhoto','hGames','hBooks','hTravel','hPadel','hArt'];
const community=[
  ['Alba León','Product designer','Barcelona',['design','product','other'],['hArt','hFilm','hClimb','hPhoto']],
  ['Leo Torres','Founding engineer','Madrid',['eng','data','product'],['hGames','hRun','hMusic','hHike']],
  ['Inés Gil','Growth lead','Valencia',['sales','growth'],['hPadel','hTravel','hMusic','hCooking']],
  ['Rui Vidal','Data scientist','Barcelona',['data','eng'],['hBooks','hFilm','hCooking','hTravel']],
  ['Clara Ríos','Product manager','Madrid',['product','sales','other'],['hHike','hBooks','hRun','hPadel']],
  ['Nora Martín','Full-stack developer','Sevilla',['eng','design'],['hFilm','hMusic','hRun']],
  ['Bruno Díaz','Account executive','Madrid',['sales','growth'],['hGames','hClimb','hTravel']],
  ['Sara Costa','UX researcher','Barcelona',['design','product'],['hBooks','hPhoto','hMusic']],
  ['Omar Vega','Analytics engineer','Málaga',['data','eng'],['hClimb','hRun','hCooking']],
  ['Álex Roca','Brand designer','Bilbao',['growth','design'],['hGames','hClimb','hArt','hPhoto']],
  ['Paula Serra','Product analyst','Palma',['product','data'],['hFilm','hPadel','hPhoto','hBooks']],
  ['Nico Cruz','Partnerships lead','Valencia',['sales','other'],['hCooking','hHike','hPadel']],
  ['Mar Vidal','Creative director','Madrid',['design','growth'],['hArt','hMusic','hTravel']],
  ['Dani Luna','Mobile engineer','Granada',['eng','product'],['hRun','hGames','hClimb']]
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
  }).sort((a,b)=>b.score-a.score);
}
function socialIcons(card){
  const paths={github:'M9 22v-3c-3.5 1-4-1.5-4-1.5-.5-1.5-1.5-2-1.5-2M15 22v-3.5c0-1-.3-1.7-.9-2.2 3.2-.4 6.4-1.6 6.4-7a5.3 5.3 0 0 0-1.4-3.7c.2-.5.5-1.8-.1-3.6 0 0-1.4-.4-4.1 1.4a15 15 0 0 0-5.8 0C6.4 1.6 5 2 5 2c-.6 1.8-.3 3.1-.1 3.6a5.3 5.3 0 0 0-1.4 3.7c0 5.4 3.2 6.6 6.4 7-.6.5-.9 1.2-.9 2.2V22',x:'M3 3h5l13 18h-5z M3 21l7.5-8M14 10l7-7',linkedin:'M5 10v10M5 5h.01M10 10v10m0-5a5 5 0 0 1 10 0v5'};
  return ['x','linkedin','github'].map(k=>{
    const h=normHandle(k,card[k]);if(!h&&!card.sample)return '';
    const label={x:'X',linkedin:'LinkedIn',github:'GitHub'}[k];
    if(!h)return `<span class="socialIcon" role="img" aria-label="${label}" title="${label} · ${t('peopleDemoIcon')}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg></span>`;
    const base={x:'https://x.com/',linkedin:'https://www.linkedin.com/in/',github:'https://github.com/'}[k];
    return `<a class="socialIcon" aria-label="${label} · ${esc(h)}" title="${label} · ${esc(h)}" href="${base}${encodeURIComponent(h)}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg></a>`;
  }).join('');
}
function peerPortrait(card){
  if(card.sample)return `<span class="portrait pixelFace" aria-hidden="true">${avatarArt(+card.id.slice(4))}</span>`;
  const initials=card.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
  return `<span class="portrait" aria-hidden="true" data-color="${card.name.charCodeAt(0)%4}">${esc(initials)}</span>`;
}
const peopleButton=(a,k,g,cls='',v='')=>`<button data-a="${a}" data-v="${v}" id="${a}${v}" class="${cls}" aria-label="${t(k)}" title="${t(k)}">${icon(g)}<span>${t(k)}</span></button>`;
function memberCard(card,shared=null){
  const allTags=[...card.areas,...card.hobbies];
  const tags=shared===null?allTags:shared.length?shared:allTags.slice(0,4);
  const state=relation(card.id)?.status;
  const actions=state==='received'?btn('acceptPeer','peopleAccept','go',card.id)+btn('declinePeer','peopleDecline','line',card.id)
    :state==='sent'?(card.sample?btn('simulatePeer','peopleSim','line',card.id):'')+btn('cancelPeer','peopleCancel','line',card.id)
    :state==='connected'?peopleButton('openPeer','peopleWrite','chat','go',card.id)
    :peopleButton('requestPeer','peopleConnect','connect','go',card.id);
  const illustration=card.sample?+card.id.slice(4):card.name.charCodeAt(0)%5;
  return `<article class="memberPanel">
    <div class="memberCover">${landscape(illustration)}${card.sample?`<span>${t('sampleLabel')}</span>`:''}</div>
    <div class="memberTop">${peerPortrait(card)}<div class="profileLinks">${socialIcons(card)}</div></div>
    <h2>${esc(card.name)}</h2><p>${esc(card.headline)}</p>
    <div class="affinity">${shared?`<b>${shared.length?icon('spark'):''}${t(shared.length?'sharedTopics':'peopleShared')}</b>`:''}
      <div>${tags.map(k=>`<span>${t(k)}</span>`).join('')}</div></div>
    ${shared?`<div class="memberActions">${actions}</div>`:''}
  </article>`;
}
function networkView(){
  if(!me.registered)return top(t('peopleForYou'),t('profileEmpty'),btn('register','joinTryout','go'));
  const allPeople=connections(me.card);
  const group=status=>allPeople.filter(x=>relation(x.person.id)?.status===status);
  const cards=(list,key)=>list.length?`<div class="memberGrid">${list.map(x=>memberCard(x.person,x.shared)).join('')}</div>`:`<p class="socialEmpty">${t(key)}</p>`;
  const received=group('received'),sent=group('sent'),friends=group('connected');
  const tab=U.peopleTab||'discover';
  const tabs=[['discover','peopleDiscover'],['requests','peopleRequests',received.length],['connected','peopleConnected',friends.length],['chats','peopleChats',unreadPeers()]];
  const panel=tab==='requests'?`<h2>${t('peopleIncoming')} · ${received.length}</h2>${cards(received,'peopleEmpty')}
    <h2>${t('peopleOutgoing')} · ${sent.length}</h2>${cards(sent,'peopleEmpty')}`
    :tab==='connected'?cards(friends,'peopleEmptyConnected')
    :tab==='chats'?peerChats(friends.map(x=>x.person))
    :cards(group(undefined),'peopleNoMore');
  return `<header class="peopleTitle"><h1>${t('net')}</h1>
    <div class="row">${peopleButton('refreshPeople','networkRefresh','refresh','line compactIcon')}${peopleButton('editCard','changeCard','edit','line')}</div></header>`+
    `<div class="communityTools">${tabs.map(([id,label,n])=>`<button data-a="peopleTab" id="people-${id}" data-v="${id}" ${press(id===tab)}>${icon({discover:'feed',requests:'connect',connected:'ppl',chats:'chat'}[id])}<span>${t(label)}</span>${badge(n)}</button>`).join('')}</div>
    ${U.peopleAlert||networkError?`<p class="note" role="status">${t(U.peopleAlert||'networkFail')}</p>`:''}
    <section class="peopleContent">${panel}</section>${tab==='chats'?'':`<p class="hint">${t('directoryNotice')}</p>`}`;
}
function cardSummary(){
  if(!me.registered)return top(t('profileEmpty'),'',btn('register','joinTryout','go'));
  return `<div class="profileStrip">${memberCard(me.card)}<div class="form"><b>${t(me.networkPending?'peerReconcile':me.sharedUntil>Date.now()?'profileShared':'profilePrivate')}</b>
    <p class="hint">${t('neverShow')}</p><div class="row">${btn('editCard','changeCard','line')}${statusControl('me',me.id)}</div></div></div>`;
}
