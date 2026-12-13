// Claude, drawing and events.
const aiP=(async()=>{if(rehearsing)return null;try{return await window.claude?.use('sample')??null}catch{return null}})();let dl=null;(async()=>{if(rehearsing)return;try{dl=await window.claude?.use('downloads')??null;if(dl)draw()}catch{}})();
let why='';
async function viaApi(q,signal){const r=await fetch('/api/claude',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw{code:r.status==429?'rate_limited':'api'};const x=await r.text(),i=x.indexOf('\u0000');if(i>=0)throw{code:x.slice(i+1)};return parseJson(x)}
async function ask(kind,input,hours=2,on){const q={kind,input,lang,hours},c=new AbortController();on?.(c);why='noai';try{const s=window.claude?await aiP:null;if(window.claude&&!s)return null;const go=()=>s?s.json(promptFor(kind,input,lang,hours),{signal:c.signal}).catch(e=>{if(e?.code=='invalid_json')return null;throw e}):viaApi(q,c.signal);return await go()??await go()}catch(e){console.warn('claude',e?.code||e?.message);why=e?.code=='not_granted'?'denied':['rate_limited','limit'].includes(e?.code)?'limit':'noai';return null}}
function canSave(){return dl||!window.claude}
async function save(name,data){if(dl){try{await dl.save({filename:name,data})}catch(e){console.warn('save',e?.code);if(e?.code!='declined'){C.msg=U.msg='nosave';draw()}}return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
const zipName=(c,k)=>`${slug(L(c.title))}${k}.zip`,shown=p=>p=='co'?(C.v=='new'?C.res:by(C.rid)):by(U.app||U.fid);
const themeRoot=document.documentElement;
const setTheme=value=>themeRoot.dataset.theme=choice(value,['light','dark'],'dark');
setTheme(load('tryout-theme','dark'));
function themeSwitch(){
  const night=themeRoot.dataset.theme==='dark',label=t(night?'dayMode':'night');
  return `<button class="themeSwitch" data-theme-toggle role="switch" aria-checked="${night}" aria-label="${t('night')}" title="${label}"><svg aria-hidden="true" viewBox="0 0 24 24">${night?'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>':'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>'}</svg></button>`;
}
const startPage=()=>`
  <div class="doors">
    <header>
      ${wordmark}
      <div class="homeTools">
        ${themeSwitch()}
        <button data-lang="${lang=='es'?'en':'es'}" id="lg">
          <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/></svg>
          ${lang=='es'?'English':'Español'}
        </button>
      </div>
    </header>
    <main>
      <h1>${t('lh').split('|').map(line=>`<span>${line}</span>`).join(' ')}</h1>
      <p>${t('homeLead')}</p>
      <div class="choose">
        ${[['me','candidate'],['co','company']].map(([k,route])=>`
          <button id="in${k}" data-go="${route}">${t('in'+k)}
            <svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
          </button>`).join('')}
      </div>
      <button id="shortDemo" data-go="demo">${icon('play')}${t('guidedDemo')}</button>
    </main>
    <div class="courtPhoto" aria-hidden="true">
      <svg viewBox="0 0 480 320" fill="none" stroke="var(--sun)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M304 169Q352 155 344 108T305 85Q292 103 313 103T353 54" stroke-dasharray="5 6"/>
        <path d="M341 61l13-11 5 16"/>
        <path d="M257 167c2-29 46-29 47 2 1 32-48 34-48 0 0-19 22-29 38-20"/>
      </svg>
    </div>
    <footer>
      <label class="workspace">${t('workspace')}<select id="ws">${teams().map(x=>`<option ${x===C.ws?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
      <button id="both" data-go="both"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M12 4v16"/></svg>${t('both')}</button>
      <button id="rst" data-rst>${icon('refresh')}${t(sure===2?'networkFail':sure?'rst2':'rst')}</button>
    </footer>
  </div>`;
const P={home:$('#home'),co:$('#co'),me:$('#me')},HTML={home:startPage,co:()=>rehearsing?pitchPage():coHtml(),me:()=>rehearsing?pitchPage():meHtml()};
let sure=0,route='home';const last={},views={};
function up(p){P[p].scrollTo(0,0)}
// The toolbar wraps at laptop widths. Keep the results and keyboard focus below its actual height.
function sizeExplorer(header){
  P.me.style.setProperty('--explore-height',header.offsetHeight+'px');
}
const exploreObserver=new ResizeObserver(([entry])=>{
  if(entry.target.isConnected)sizeExplorer(entry.target);
});
function bindExplorer(){
  exploreObserver.disconnect();
  const header=$('.exploreHeader',P.me);
  if(header){sizeExplorer(header);exploreObserver.observe(header)}
}
function refreshExplorer(patch,keepList=false){
  const pane=P.me;
  if(!$('.exploreHeader',pane))return goU(patch);
  if(pane.clientWidth<=860){
    Object.assign(U,patch);draw();
    if(keepList||'rec' in patch)up('me');
    return;
  }
  Object.assign(U,patch);
  draw();
  const results=$('.jobResults',pane),header=$('.exploreHeader',pane);
  if(!keepList)results.scrollTop=0;
  // Bring the new detail to the top without making the pinned controls jump.
  const first=$('.explorer #det',pane)||results;
  const gap=first.getBoundingClientRect().top-header.getBoundingClientRect().bottom;
  if(gap<0)pane.scrollTop+=gap;
}
function tick(){const l=$('[data-left]',P.me),e=$('[data-el]',makerBox);if(l&&U.app){
 const m=apps[U.app];l.textContent=expired(m)?t('expired'):left(m);
 if(expired(m)){l.classList.add('expired');for(const button of $$('#next,#submit,[data-pitch=send],[data-pitch=prepare],[data-pitch=screen],#pitch-video',P.me))button.disabled=true}
}if(e)e.textContent=Math.floor((Date.now()-C.t0)/1e3);
}
function draw(){document.documentElement.lang=lang;const h=location.hash.slice(1),wide=innerWidth>=900;route=rehearsing?pitch.side:h=='both'&&wide?'both':h=='company'||h=='both'?'co':h=='candidate'?'me':'home';document.body.className=route;
for(const p in P){const on=route==p||route=='both'&&p!='home',el=P[p];el.hidden=!on;if(!on){if(last[p])$$('audio,video',el).forEach(m=>m.pause());last[p]='';continue}const x=HTML[p]();if(x===last[p])continue;
const a=el.contains(document.activeElement)?document.activeElement:null,id=a?.id,sel=a&&a.matches('textarea,input[type=text]')?[a.selectionStart,a.selectionEnd]:null,nt=$('#newtag',el)?.value,y=el.scrollTop,jobs=$('.jobResults',el)?.scrollTop;
$$('audio,video',el).forEach(m=>m.pause());el.innerHTML=x;const log=$('#peer-log',el);if(log)log.scrollTop=log.scrollHeight;if(p==='co'){bindPlayer();filterJobs()}else if(p==='me')bindExplorer();last[p]=x;el.scrollTop=y;if(jobs&&$('.jobResults',el))$('.jobResults',el).scrollTop=jobs;if(nt&&$('#newtag',el))$('#newtag',el).value=nt;const f=id&&$('#'+CSS.escape(id),el);if(f){f.focus({preventScroll:true});if(sel&&f.setSelectionRange)f.setSelectionRange(...sel)}
const key=p=='co'?[C.v,C.rid,C.sid,!!C.res,C.busy].join():p=='me'?[U.v,U.app,apps[U.app]?.step,apps[U.app]?.qi,U.fid,U.sid].join():'';if(views[p]&&views[p]!=key&&!matchMedia('(prefers-reduced-motion:reduce)').matches)($('.explorer #det',el)||$('main',el))?.animate([{opacity:.4},{opacity:1}],{duration:160,easing:'ease-out'});views[p]=key||'h';
const li=$('.people',el),se=$('.people [aria-pressed=true]',el);if(se)li.scrollLeft=se.offsetLeft-4}drawMaker();tick()}
const go=h=>{sure=0;location.hash=h;
 if(rehearsing||h==='demo')return;
 if(h==='home'){U.join=C.join=null}
 if(h==='candidate'&&!me.registered)beginRegistration('me',me.id,true);
 if(h==='company'&&!registered('co',C.ws))beginRegistration('co',C.ws,true);
 draw();for(const p in P)up(p)};
document.addEventListener('click',e=>{const x=e.target.closest('button');if(!x||x.disabled||!x.closest('.pane'))return;const d=x.dataset,p=x.closest('.pane').id,A=p=='co'?AC:AU;
if('themeToggle'in d){setTheme(themeRoot.dataset.theme==='dark'?'light':'dark');saveL('tryout-theme',themeRoot.dataset.theme);draw();$('.themeSwitch',P[p])?.focus({preventScroll:true});return}
if(d.pitch&&rehearsing){pitchAction(d.pitch);return}
if(d.join){joinAction(p,d);return}
if(d.download){downloadWork(d.download,x);return}
if(d.lang){lang=d.lang;try{if(!rehearsing)localStorage.setItem('tryout-lang',lang)}catch{}draw()}else if(d.go)go(d.go);else if('rst'in d){if(sure)wipe();else{sure=1;draw()}}else if(d.view)A.view(d.view);
else if(d.a=='copy')copy(files(shown(p))[d.v],x);else if(d.a=='down'){const m=files(shown(p))[d.v];save(/\.js$/.test(m.name)&&dl?m.name+'.txt':m.name,body(m))}else if(d.a)A[d.a](d.v,x)});
async function copy(m,x){try{await navigator.clipboard.writeText(body(m));x.textContent=t('copied')}catch{getSelection().selectAllChildren(x.closest('.mat').querySelector('pre,.scroll'))}}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='peer-input'&&!e.shiftKey&&!e.isComposing){e.preventDefault();AU.sendPeer(U.peer);return}
if(e.key==='Enter'&&e.target.id==='job-url'&&!C.loading){AC.fetchJob();return}if(e.key=='Enter'&&e.target.id=='newtag'){e.preventDefault();AU.addtag()}});
document.addEventListener('input',e=>{const x=e.target,d=x.dataset;
if(d.joinField){const f=joinOwner(x.closest('.pane').id).join;if(!f)return;
 f[d.joinField]=x.type==='checkbox'?x.checked:x.value;
 if(d.joinField==='share'){draw();return}
 if(d.joinField==='name')f.nameEdited=!!x.value.trim();
 if(d.joinField==='cv'){f.example=false;f.filename=''}return}
if(x.id==='profile-hours'){AU.myh(x.value);return}
if(x.id==='role-query'){refreshExplorer({jobQuery:x.value,fid:null});return}
if(x.id==='member-query'){U.memberQuery=x.value;U.memberId=null;draw();return}
if(x.id==='peer-query'){U.peerQuery=x.value;draw();return}
if(x.id==='peer-input'){drafts.set(U.peer,x.value);$('[data-a=sendPeer]',P.me).disabled=!!U.sendingPeer||!x.value.trim();return}
if(x.id==='person-query'){C.query=x.value;draw();return}
if(x.id==='job-url'){C.url=x.value;if(C.loading||C.source||C.jobs){clearSource();C.jd='';C.jobs=null;draw()}return}
if(x.id==='job-filter'){C.filter=x.value;filterJobs();return}
if(x.id=='jd'){C.jd=x.value;if(C.loading){clearSource();draw()}if(C.ex!=null){C.ex=null;$('#ready',P.co)?.remove();$$('[data-a=exj]',P.co).forEach(q=>q.ariaPressed='false')}}
else if(x.id==='resume-source'){U.cvDraft=x.value}
else if(d.career){
 const target=d.index===undefined?U.editCareer:U.editCareer.items[d.index];
 target[d.career]=x.value;
}
else if(d.s==='hours')C.hours=+x.value;
else if(d.s){if(d.s=='metxt')U.metxt=x.value;else C[d.s]=x.value}
else if(d.e==='manswer'||d.e==='mkeys'){const m=C.res.model||{};C.res.model={...m,[d.e==='manswer'?'answer':'keys']:d.e==='manswer'?x.value:x.value.split(/\n/).map(v=>v.trim()).filter(Boolean).slice(0,6),ok:0,edited:1};const st=$('#mstat',P.co);if(st)st.textContent=modelStatus(C.res);const ok=$('#mok',P.co);if(ok)ok.disabled=!modelOf(C.res);$('#modeled',P.co)?.classList.remove('ok')}
else if(d.e){if(d.e==='q'||d.e==='look'){
  C.res[d.e==='q'?'qs':'look']=x.value.split(/\n/).map(v=>v.trim()).filter(Boolean);
  if(d.e==='look')delete C.res.guide;
}
else{
  if(d.e==='hours')C.hours=C.res.hours=+x.value;
  else C.res[d.e]=x.value;
  if(d.e==='type'){
    C.res.kind=settings({type:x.value}).kind;
    $('#e-kind',P.co).value=C.res.kind;
  }
  if(d.e==='type'||d.e==='kind')$('#reviewChecklist',P.co).innerHTML=checklist(C.res);
  if(d.e==='co')for(const el of $$('#pub,#pubBottom',P.co))el.textContent=t(publishLabel(C.res));
}
$('#poster',P.co).innerHTML=bibTop(C.res)}
else if(d.m){apps[U.app][d.m]=x.value;keepMe()}
else if('say'in d){const m=apps[U.app];m.ans[m.qi]={...m.ans[m.qi],t:x.value,s:0};keepMe();$('#next',P.me).disabled=expired(m)||savingMedia.has(m)||!answered(by(U.app),m,m.qi)}});
document.addEventListener('toggle',e=>{
 if(e.target.isConnected&&e.target.matches('.filterpanel'))U.filtersOpen=e.target.open;
},true);
document.addEventListener('change',async e=>{const x=e.target;if(x.id=='job'){AC.subs(x.value);return}if(x.id=='ws'){C.join=null;clearSource();C.run=(C.run||0)+1;C.ctl?.abort();goC({ws:x.value,query:'',reviewFilter:'',v:'home',res:null,rid:null,sid:null,busy:0,jd:'',url:'',jobs:null,pub:null});return}const f=x.type=='file'&&x.files[0];
if(x.id==='list-mcp'&&C.res){if(x.checked)mcpOptIn.add(C.res);else mcpOptIn.delete(C.res);return}
if(x.id==='person-status'){C.reviewFilter=x.value;draw();return}
if(x.dataset.filter){
 const key=x.dataset.filter;U.filter??={};U.filtersOpen=true;
 if(key==='city'){me.city=x.value;if(!me.city)U.filter.near=false;keepMe()}else U.filter[key]=x.type==='checkbox'?x.checked:x.value;
 if(key==='near'&&x.checked)U.filter.office='';
 if(key==='office'&&x.value)U.filter.near=false;
 refreshExplorer({fid:null});return
}
if(x.id==='remember'){me.remember=x.checked;keepMe();draw();return}
if(x.id==='attach'){
  const m=apps[U.app];m.attach=x.checked;m.cvText??=me.cvText;m.cvName??=me.name;keepMe();draw();return
}
if(!f)return;
if(rehearsing&&x.id==='pitch-cv'){pitchAction('cv',f);return}
if(rehearsing&&x.id==='pitch-video'){pitchAction('clip',f);return}
if(x.id==='join-cvfile'){U.join.example=false;await readRegistrationCV(f);return}
if(x.id==='cv-upload'){
  const m=apps[U.app];U.msg='';readingCV.add(m);draw();
  try{m.cvText=await readFile(f)}catch{m.cvText='';U.msg='nofile'}
  finally{readingCV.delete(m);keepMe();draw()}
  return
}
if('vid'in x.dataset||x.id==='artifact'){await addMedia(f,x.id==='artifact'?'file':'clip');return}
if(x.id==='draftfile'){
  try{if(f.size>50000)throw Error('Size');acceptDraft(JSON.parse(await f.text()))}
  catch{C.msg='invalidJSON';draw()}return
}
const S=x.id=='jdfile'?C:U;S.msg='';try{const s=await readFile(f);if(S==C){clearSource();C.jobs=null;C.url='';C.jd=s}else{U.cvDraft=s}}catch(err){console.warn('file',err?.message);S.msg='nofile'}draw()});
addEventListener('hashchange',()=>{
  if(rehearsing!==guidedRoute()){location.reload();return}
  if(!rehearsing)resolveMcpLink();
  draw()
});addEventListener('resize',()=>{if(location.hash=='#both')draw()});
addEventListener('storage',e=>{if(rehearsing)return;if(e.key==='tryout-theme'){setTheme(load('tryout-theme',''));draw()}if(e.key=='tryout-lang'&&e.newValue){lang=e.newValue;draw()}});
const beat=setInterval(tick,250);
if(!rehearsing)resolveMcpLink();
draw();
if(!rehearsing)syncListings();
configReady.then(async()=>{
  if(['live','sandbox'].includes(proofMode)){
    await Promise.all([['me',me.id],['co',C.ws]].filter(([side,id])=>registered(side,id)).map(([side,id])=>verification(side,id,'check')));
  }
  draw()
});
