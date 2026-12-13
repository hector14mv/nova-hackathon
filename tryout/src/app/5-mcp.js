// Optional loopback handoff. No MCP operation can grant verification or create an application record.
const hasLocalMcp=!rehearsing&&document.documentElement.hasAttribute('data-local-mcp')&&
  location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
const supportsListings=hasLocalMcp&&!!navigator.locks?.request;
const mcpStorage='tryout-mcp-listings';
const mcpOptIn=new WeakSet();
let mcpFeedback='',mcpTurn=0;
async function localMcpRequest(payload){
  if(!hasLocalMcp)throw Error('Local server required');
  const response=await fetch('/api/mcp',{method:'POST',redirect:'error',cache:'no-store',
    headers:{'content-type':'application/json','x-tryout-local':'1'},body:JSON.stringify(payload),
    signal:AbortSignal.timeout(4500)});
  if(!response.ok)throw Error('Local request failed');
  return response.json();
}
function listedRoles(){
  const data=load(mcpStorage,{});
  return {owner:typeof data.owner==='string'?data.owner:'',ids:arr(data.ids).filter(id=>typeof id==='string'&&okId(id))};
}
function mcpCreateOption(c){
  if(!supportsListings)return '';
  return `<label class="mcpOpt"><input type="checkbox" id="list-mcp" ${mcpOptIn.has(c)?'checked':''}>
      <span>${t('mcpInclude')}<small>${t('mcpPublic')}</small></span></label>`;
}
function mcpListing(c){
  if(!supportsListings||SROLES.some(x=>x.id===c.id))return '';
  const shown=listedRoles().ids.includes(c.id);
  return `<div class="mcpBox"><b>${t('localAssistant')}</b><p>${t('mcpPublic')}</p>
    <div class="row"><code>${esc(c.id)}</code>${btn('mcpList',shown?'mcpRemove':'mcpInclude','line',c.id,c.off&&!shown)}</div>
    ${mcpFeedback?`<p role="status">${t(mcpFeedback)}</p>`:''}</div>`;
}
// Hold the same origin-wide lock across the read, opt-in change and HTTP acknowledgement.
// Another company tab can be ahead of our storage event, so always project the persisted roles.
async function updateListings({clear=false,id,include}={}){
  if(!supportsListings){
    if(clear)try{localStorage.removeItem(mcpStorage)}catch{}
    return;
  }
  try{
    await navigator.locks.request(mcpStorage,async()=>{
      let {owner,ids}=listedRoles();
      const stored=load(KEY,{}).roles||{};
      const role=k=>Object.hasOwn(stored,k)?fixRole(k,stored[k]):null;
      if(id){
        const c=role(id);
        if(include&&(!c||c.off))throw Error('Role unavailable');
        ids=ids.filter(k=>k!==id);
        if(include)ids.push(id);
        owner||=crypto.randomUUID();
        localStorage.setItem(mcpStorage,JSON.stringify({owner,ids}));
        mcpFeedback='mcpSync';draw();
      }
      if(clear)localStorage.removeItem(mcpStorage);
      if(!owner)return;
      const openings=clear?[]:ids.map(role).filter(c=>c&&!c.off).map(c=>publicOpening(c,lang));
      // A running pre-upgrade dev server still reads the legacy preview fields. Never send the brief.
      const payload=openings.map(o=>({...o,estimatedHours:o.timeLimitHours,title:o.role,problem:t('unlock')}));
      const data=await localMcpRequest({action:'sync',owner,openings:payload});
      if(data.count!==openings.length)throw Error('Incomplete sync');
      mcpFeedback=include===false||!openings.length?'mcpRemoved':'mcpReady';
    });
  }catch{mcpFeedback='mcpFailed'}
  if(!clear)draw();
}
function syncListings(clear=false){
  if(clear||listedRoles().owner)return updateListings({clear});
}
function setMcpListing(id,include){
  if(!by(id)||SROLES.some(c=>c.id===id))return;
  return updateListings({id,include});
}
addEventListener('storage',e=>{
  if(e.key===mcpStorage){mcpFeedback='';draw()}
});
function reviewMcpCandidate(data,share){
  const id=data?.id;
  const c=typeof id==='string'&&okId(id)&&Object.hasOwn(all('roles'),id)&&by(id);
  if(!c||c.off){U.mcpError='mcpMissing';draw();return}
  const submitted=all('subs')[sidOf(id)];
  if(submitted){U.assistant=null;AU.openm(submitted.id);return}
  const keys=['built','cut',...evidenceKeys(c)];
  if(allowsLink(c))keys.push('link');
  if(settings(c).kind==='software')keys.push('demo');
  const fields={};
  for(const key of keys){
    if(typeof data[key]!=='string'||!data[key].trim())continue;
    const value=data[key].trim(),url=key==='link'||key==='demo';
    if(value.length>(url?400:['built','cut'].includes(key)?4000:1200)||url&&!safeSite(value))throw Error('Invalid field');
    fields[key]=value;
  }
  goU({v:'feed',rec:0,app:null,fid:id,detail:true,jobQuery:'',filter:{},mcpError:'',
    assistant:{id,fields,share}});
}
const stagedInput=(id,m=apps[id])=>U.assistant?.id===id&&!m?.done&&(!m||m.step===1)
  ?Object.entries(U.assistant.fields).filter(([k])=>!L(m?.[k]).trim()):[];
function mcpReview(c){
  if(U.assistant?.id!==c.id)return '';
  const inputs=stagedInput(c.id);
  const names={link:'fl',demo:'demoURL',built:'fb',cut:'fc'};
  return `<aside class="mcpBox" id="assistant-preview">
    <div class="mcpTop"><strong>${icon('spark')}${t('mcpSource')}</strong>${btn('discardMcp','mcpDismiss','line')}</div>
    ${U.assistant.share?'<p>'+t('mcpZipRequest')+'</p>':''}
    <p>${t(inputs.length?'mcpFill':apps[c.id]?'mcpKeep':'mcpStart')}</p>
    ${inputs.length?`<details><summary>${t('mcpViewFields')} · ${inputs.length}</summary>${inputs.map(([k,v])=>`<h3>${t(names[k]||k)}</h3><p>${esc(v)}</p>`).join('')}</details>`:''}
  </aside>`;
}
function applyStagedInput(id,m){
  if(U.assistant?.id!==id)return;
  for(const [k,v] of stagedInput(id,m))m[k]=v;
  materialRequest=U.assistant.share?{id,share:U.assistant.share,user:me.id}:null;
  U.assistant=null;
}
function mcpNotice(key){
  return key?`<p class="note" role="status">${t(key)}</p>`:'';
}
async function resolveMcpLink(){
  const turn=++mcpTurn;
  const match=location.hash.match(/^#(company|candidate)\?(review|challenge|draft)=(.*)$/);
  if(U.mcpError==='mcpLoading')U.mcpError='';
  if(C.msg==='mcpLoading')C.msg='';
  if(!match)return;
  const [,side,action,value]=match;
  history.replaceState(null,'','#'+side);
  const candidate=side==='candidate';
  if(candidate)Object.assign(U,{v:'feed',app:null,assistant:null,mcpError:''});
  try{
    if(action==='draft'&&!candidate){
      if(value.length>40000)throw Error('Size');
      acceptDraft(JSON.parse(decodeURIComponent(value)));
    }else if(action==='challenge'&&candidate){
      reviewMcpCandidate({id:decodeURIComponent(value)});
    }else if(action==='review'&&/^[a-f0-9]{48}$/.test(value)){
      if(candidate)U.mcpError='mcpLoading';
      else Object.assign(C,{v:'new',res:null,msg:'mcpLoading'});
      draw();
      const {draft,share}=await localMcpRequest({action:'take',kind:side,token:value});
      if(turn!==mcpTurn||location.hash!=='#'+side)return;
      if(candidate){
        if(U.v!=='feed'||U.app||U.join){U.mcpError='';return}
        reviewMcpCandidate(draft,share);
      }else if(C.v==='new'&&!C.res&&!C.join){if(draft?.generated)await openGenerated(draft);else acceptDraft(draft)}
    }else throw Error('Unsupported request');
  }catch{
    if(turn!==mcpTurn)return;
    if(candidate)U.mcpError=action==='challenge'?'mcpMissing':'mcpInvalid';
    else goC({v:'new',res:null,msg:action==='draft'?'invalidJSON':'mcpInvalid'});
    draw();
  }
}

// An accepted application may offer a separate, explicit transfer. Never persist the grant.
let materialRequest=null;
function materialAction(c){
  const r=materialRequest;
  if(!r||r.id!==c.id||r.user!==me.id||c.off||expired(apps[c.id]))return '';
  return '<aside class="mcpBox"><p role="status">'+t(r.message||'mcpZipNote')+'</p>'+
    (r.message?'':btn('shareZip','mcpZipShare','line','',r.busy))+'</aside>';
}
async function shareCandidateZip(){
  const r=materialRequest;
  if(!r||r.busy||r.message||U.app!==r.id||r.user!==me.id)return;
  r.busy=true;
  try{
    if(!await allowAction('me',r.user))return;
    const c=by(r.id),m=load('tryout-apps',{})[r.id];
    if(r!==materialRequest||U.app!==r.id||r.user!==me.id||!c||c.off||!m||m.done||expired(m)||all('subs')[sidOf(r.id)])throw Error('Unavailable');
    const bytes=candidateZip(c,lang);
    if(bytes.length>4*1024*1024){r.message='mcpZipLarge';return}
    const reply=await localMcpRequest({action:'share',id:r.id,share:r.share,zip:materialBase64(bytes)});
    if(!reply.shared)throw Error('Transfer failed');
    r.message='mcpZipSent';
  }catch{r.message='mcpZipError'}
  finally{r.busy=false;draw()}
}

// How to use our own MCP server from the two places where it helps. Every command here runs as written from tryout/.
const mcpGuideOpen={co:false,me:false};
const mcpPort=()=>hasLocalMcp&&location.port||'18432';
const mcpCommand=()=>`claude mcp add tryout -e PORT=${mcpPort()} -- node "$PWD/mcp.mjs"`;
const copyLine=text=>`<div class="cmd"><code>${esc(text)}</code><button type="button" class="line" data-copy>${t('copyLine')}</button></div>`;
const mcpTools={co:['import_jobs','generate_tryout','create_challenge_draft'],me:['get_challenge','apply_to_challenge','download_challenge_materials']};
// `beside` is the other way to do the same thing, shown at the same size.
function mcpGuide(side,c,beside=''){
  if(rehearsing)return '';
  const open=mcpGuideOpen[side],company=side==='co';
  const toggle=`<button id="useMcp-${side}" data-a="useMcp" class="line" aria-expanded="${open}">${t(company?'mcpUseCo':'mcpUseMe')}</button>`;
  const choices=`<div class="acts">${beside}${toggle}</div>`;
  if(!open)return `<div class="mcpUse">${choices}</div>`;
  const link=company&&hasLocalMcp?assistantLinks.co:null,code=link?.code&&link.expires>Date.now()&&link.code.slice(0,4)+'-'+link.code.slice(4);
  const ask=company?(code?t('mcpAskCode').replace('{code}',code)+' ':'')+t(c?.src?'mcpAskCo':'mcpAskPaste').replace('{src}',()=>c?.src):
    t('mcpAskMe').replace('{id}',c.id).replace('{co}',()=>c.co);
  // Roles published in this browser reach the MCP catalogue only when the company lists them.
  const hidden=!company&&!SROLES.some(x=>x.id===c.id)&&!listedRoles().ids.includes(c.id);
  return `<div class="mcpUse">${choices}<div class="mcpBox" id="mcp-guide-${side}">
    <p>${t(company?'mcpLeadCo':'mcpLeadMe')}</p>
    ${hasLocalMcp?'':`<p class="note">${t('mcpSetup')}</p>`}
    <ol><li>${t('mcpAdd')}${copyLine(mcpCommand())}</li>
      ${company&&hasLocalMcp?`<li>${t('mcpLinkStep')}${link?.error?`<p role="alert">${t('linkError')}</p>`:''}${code?`<p role="status">${t('linkOnce')}</p>`:''}
        <div class="acts">${btn('linkAssistant',code?'linkAgain':'linkGo','line')}</div></li>`:''}
      <li>${t('mcpAsk')}${copyLine(ask)}</li></ol>
    ${hidden?`<p class="note">${t('mcpHidden')}</p>`:''}
    <small>${t('mcpToolsUsed')} ${mcpTools[side].map(x=>`<code>${x}</code>`).join(' · ')}<br>${t('mcpOther')} <code>npm run --silent mcp:config</code></small>
  </div></div>`;
}
function toggleMcpGuide(side){mcpGuideOpen[side]=!mcpGuideOpen[side];draw()}
document.addEventListener('click',async e=>{
  const button=e.target.closest?.('[data-copy]');
  if(!button)return;
  const code=button.previousElementSibling;
  try{await navigator.clipboard.writeText(code.textContent);button.textContent=t('copied')}
  catch{getSelection().selectAllChildren(code)}
});
