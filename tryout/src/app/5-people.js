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
].map(([name,job,city,areas,hobbies],i)=>({id:'demo'+i,name,job,city,index:i,headline:job+' · '+city,areas,hobbies,sample:true}));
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
  if(card.sample)return samplePortrait(card.index);
  const initials=card.name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
  return `<span class="portrait" aria-hidden="true" data-color="${card.name.charCodeAt(0)%4}">${esc(initials)}</span>`;
}
const peopleButton=(a,k,g,cls='',v='')=>`<button data-a="${a}" data-v="${v}" id="${a}${v}" class="${cls}" aria-label="${t(k)}" title="${t(k)}">${icon(g)}<span>${t(k)}</span></button>`;
function interests(keys,title,common=false){
  if(!keys.length)return '';
  return `<div class="topics${common?' overlap':''}"><h3>${common?icon('spark'):''}${t(title)}</h3>
    <div>${keys.map(k=>`<span>${t(k)}</span>`).join('')}</div></div>`;
}
function memberActions(card,detail=false){
  const suffix=detail?'-profile':'';
  const action=(a,k,g,cls='go')=>`<button class="${cls}" data-a="${a}" data-v="${card.id}" id="${a}${card.id}${suffix}" title="${t(k)}" aria-label="${t(k)} · ${esc(card.name)}">${g?icon(g):''}<span>${t(k)}</span></button>`;
  switch(relation(card.id)?.status){
    case 'received':return action('acceptPeer','peopleAccept','check')+action('declinePeer','peopleDecline','cross','line');
    case 'sent':return (card.sample?action('simulatePeer','peopleSim','check','line'):'')+action('cancelPeer','peopleCancel','cross','line');
    case 'connected':return action('openPeer','peopleWrite','chat');
    default:return action('requestPeer','peopleConnect','connect');
  }
}
function memberCard(card,shared=null){
  const other=[...card.areas,...card.hobbies].filter(k=>!shared?.includes(k)&&(!card.sample||k!=='other'));
  return `<article class="memberPanel">
    <div class="profileIntro">
      <div class="profilePhoto">${peerPortrait(card)}${card.sample?`<small class="sampleCaption" title="${t('peopleDemo')}">${t('sampleLabel')}</small>`:''}</div>
      <div>
        <h2 tabindex="-1" id="member-name">${esc(card.name)}</h2>
        ${card.headline?`<p>${esc(card.job||card.headline)}</p>`:''}
        ${card.city?`<span class="peerCity">${icon('location')}${esc(card.city)}</span>`:''}
        <div class="profileTools">${shared?`<div class="memberActions">${memberActions(card,true)}</div>`:''}
          <div class="profileLinks">${socialIcons(card)}</div></div>
      </div>
    </div>
    ${card.sample?`<p class="memberBio">${t('intro'+card.index)}</p>`:''}
    ${shared?interests(shared,'sharedTopics',true):''}
    ${interests(other,shared?.length?'peopleOther':'peopleTopics')}
    ${card.sample?`<div class="conversationIdea">${icon('coffee')}<div><b>${t('peopleTalk')}</b><p>${t('topic'+card.index)}</p></div></div>`:''}
  </article>`;
}
function directoryRow({person:c,shared},selected){
  const state=relation(c.id)?.status;
  const tags=shared.length?shared:c.hobbies;
  const teaser=tags.slice(0,3).map(t).join(' · ');
  return `<article class="directoryRow ${state||''} ${selected?'isSelected':''}">
    <button class="profilePick" data-a="selectMember" data-v="${c.id}" id="selectMember${c.id}" ${press(selected)} aria-label="${t('peoplePreview')} · ${esc(c.name)}">
      ${peerPortrait(c)}
      <span class="rowText"><b>${esc(c.name)}${c.sample&&onlineCards.length?`<span class="sampleFlag">${t('sampleLabel')}</span>`:''}</b>${c.headline?`<span>${esc(c.headline)}</span>`:''}
        <small class="${shared.length?'mutual':''}">${shared.length?icon('spark'):''}${esc(teaser)}${tags.length>3?' +'+(tags.length-3):''}</small>
      </span>
    </button>
    <div class="quickPeer">${memberActions(c)}</div>
  </article>`;
}
function directory(matches,tab){
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const q=normalize(U.memberQuery||'').trim();
  const results=matches.filter(({person:c})=>normalize([c.name,c.headline,...c.areas.map(t),...c.hobbies.map(t)].join(' ')).includes(q));
  const first=results.findIndex(m=>m.person.id===U.highlight);
  if(first>0)results.unshift(...results.splice(first,1));
  const selected=results.find(m=>m.person.id===U.memberId)||results[0];
  const row=m=>directoryRow(m,m===selected);
  const section=(state,key)=>{
    const rows=results.filter(m=>relation(m.person.id)?.status===state);
    return rows.length?`<h2 class="directoryGroup">${t(key)} <span>${rows.length}</span></h2>${rows.map(row).join('')}`:'';
  };
  const requests=()=>relation(U.highlight)?.status==='sent'
    ?section('sent','peopleOutgoing')+section('received','peopleIncoming')
    :section('received','peopleIncoming')+section('sent','peopleOutgoing');
  const rows=tab==='requests'?requests():results.map(row).join('');
  const emptyKey=q?'peopleNoMatch':tab==='requests'?'peopleEmpty':tab==='connected'?'peopleEmptyConnected':'peopleNoMore';
  const focused=selected&&selected.person.id===U.memberId;
  return `<section class="memberGrid ${focused?'viewingMember':''}">
    <div class="directory">
      <div class="peopleSearch">${icon('find')}<input type="text" id="member-query" placeholder="${t('peopleLookup')}" aria-label="${t('peopleLookup')}" value="${esc(U.memberQuery||'')}">
        ${q?peopleButton('clearMembers','peopleClear','cross','compactIcon'):''}</div>
      ${rows||`<div class="socialEmpty"><p>${t(emptyKey)}</p>${!q&&tab!=='discover'?btn('peopleTab','peopleDiscover','line','discover'):''}</div>`}
    </div>
    ${selected?`<div class="memberDetail">${peopleButton('backMembers','peopleBack','back','backlist memberBack')}${memberCard(selected.person,selected.shared)}</div>`:''}
  </section>`;
}
function networkView(){
  if(!me.registered)return top(t('peopleForYou'),t('profileEmpty'),btn('register','joinTryout','go'));
  const allPeople=connections(me.card);
  const group=status=>allPeople.filter(x=>relation(x.person.id)?.status===status);
  const received=group('received'),sent=group('sent'),friends=group('connected');
  const tab=U.peopleTab||'discover';
  const tabs=[['discover','peopleDiscover'],['requests','peopleRequests',received.length],['connected','peopleConnected',friends.length],['chats','peopleChats',unreadPeers()]];
  const panel=tab==='chats'?peerChats(friends.map(x=>x.person)):directory(tab==='requests'?[...received,...sent]:tab==='connected'?friends:group(undefined),tab);
  return `<header class="peopleTitle"><h1>${t('net')}</h1>
    <div class="communityTools">${tabs.map(([id,label,n])=>`<button data-a="peopleTab" id="people-${id}" data-v="${id}" ${press(id===tab)}><span>${id==='connected'?`<span class="fullTab">${t(label)}</span><span class="shortTab">${t('shortContacts')}</span>`:t(label)}</span>${badge(n)}</button>`).join('')}</div>
    <div class="row">${peopleButton('refreshPeople','networkRefresh','refresh','compactIcon')}${peopleButton('editCard','changeCard','edit','line')}</div></header>
    ${U.peopleAlert||networkError?`<p class="note" role="status">${t(U.peopleAlert||'networkFail')}</p>`:''}
    <section class="peopleContent">${panel}</section>${tab==='chats'?'':`<p class="hint">${t('peopleNote')} ${t('directoryNotice')}</p>`}`;
}

function cardSummary(){
  if(!me.registered)return top(t('profileEmpty'),'',btn('register','joinTryout','go'));
  return `<div class="profileStrip">${memberCard(me.card)}<div class="form"><b>${t(me.networkPending?'peerReconcile':me.sharedUntil>Date.now()?'profileShared':'profilePrivate')}</b>
    <p class="hint">${t('neverShow')}</p><div class="row">${btn('editCard','changeCard','line')}${statusControl('me',me.id)}</div></div></div>`;
}
