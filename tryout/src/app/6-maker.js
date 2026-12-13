// The generation pop-up. It lives outside the panes, so a redraw behind it never closes it.
// C.maker: 'working' while Claude runs, 'ready' to approve the draft, 'failed' with a way out.
const makerBox=document.createElement('dialog');
makerBox.className='maker';
makerBox.setAttribute('aria-labelledby','maker-title');
const preparedDrafts=new WeakSet();
const exampleNote=c=>preparedDrafts.has(c)?`<p class="note" role="note">${t('agentFallback')}</p>`:'';
const generateButton=(disabled=false)=>`<button id="gen" data-a="gen" class="go generate" ${disabled?'disabled':''}>${icon('spark')}${t('gen')}</button>`;
// The posting we keep an example for: one of the sample jobs, or the demo vacancy.
const preparedRole=()=>C.ex!=null?JD[C.ex].c:sourceKey(C.source||{})==='bcn'?SROLES.find(c=>c.id==='bcn'):null;

// Once a vacancy is chosen there is one thing to do.
function vPicked(){
  return top(t('newh'))+`<div class="two picked">
    <div>${jobDetails(C.source)}<p class="hint" role="status">${t(C.cached?'copySource':'liveSource')}</p>
      ${C.jobs?btn('jobBack','jobBack','joblink'):btn('redo','redo','joblink')}</div>
    <div class="sheet form">
      <div class="pair"><label>${t('hours')}<select id="challenge-hours" data-s="hours">${durationOptions(C.hours)}</select></label>
        <div><span class="lab">${t('days')}</span>${opts([3,7,14],C.days,'days',n=>`${n} ${t('d')}`)}</div></div>
      ${msg(C)}<p>${t('makerLead')}</p>${generateButton()}
      <div class="row">${btn('manual','manual','line')}${C.ex!=null?btn('ready','ready','line'):''}</div>
      ${mcpGuide('co',C.source)}
      <details ${C.msg==='short'?'open':''}><summary>${t('makerText')}</summary>
        <textarea id="jd" class="big" aria-label="${t('jd')}">${esc(L(C.jd))}</textarea></details>
    </div></div>`;
}
function makerHtml(){
  const c=C.res||C.source||(C.ex!=null?JD[C.ex].c:{co:C.ws});
  const head=`<header>${companyMark(c)}<div><strong>${esc(L(c.role)||c.co)}</strong><span>${esc([L(c.role)&&c.co,placeOf(c)].filter(Boolean).join(' · '))}</span></div>
    ${C.maker==='working'?'<span class="makerClock" aria-hidden="true"><b data-el></b> s</span>':''}</header>`;
  const title=key=>`<h2 id="maker-title" tabindex="-1">${t(key)}</h2>`;
  if(C.maker==='working')return `${head}${title('makerTitle')}
    ${C.progress?agentProgress(C.progress,1):`<p role="status">${t(C.fix?'fixing':'reading')}</p>`}
    <div class="row">${btn('stop','stop','line')}</div>`;
  if(C.maker==='failed')return `${head}${title('makerFailed')}<p role="alert">${t(C.msg||'noai')}</p>
    <div class="row">${btn('makerAgain','agentRetry','go')}${!C.res&&preparedRole()?btn('makerExample','makerExample','line'):''}${btn('makerClose','stop','line')}</div>`;
  const names=files(c).map(m=>m.name);
  return `${head}<p class="kicker" role="status">${icon('check')}${t('makerReady')}</p>
    <h2 id="maker-title" tabindex="-1">${esc(L(c.title))}</h2>
    <div class="makerBody">${agentProof(agentRuns.get(c))}${exampleNote(c)}${C.msg?`<p class="note">${t(C.msg)}</p>`:''}
      <p>${esc(L(c.task))}</p>
      <dl><dt>${t('deliver')}</dt><dd>${esc(L(c.deliver))}</dd>
        ${names.length?`<dt>${t('mats')}</dt><dd>${esc(names.join(', '))}</dd>`:''}
        <dt>${t('look')}</dt><dd><ul>${c.look.map(x=>`<li>${esc(L(x))}</li>`).join('')}</ul></dd>
        ${c.qs.length&&L(c.qs[0])?`<dt>${t('vq')}</dt><dd>${esc(L(c.qs[0]))}</dd>`:''}</dl></div>
    <div class="row">${btn('makerPublish',publishLabel(c)==='pub'?'makerPublish':publishLabel(c),'go')}${btn('makerEdit','makerEdit','line')}</div>`;
}
let makerShown='',makerPhase='';
function drawMaker(){
  const on=C.maker&&!rehearsing&&['co','both'].includes(route);
  if(!on){if(makerBox.open){makerBox.close();makerBox.remove()}makerShown=makerPhase='';return}
  const html=makerHtml();
  if(html!==makerShown){
    const focused=makerBox.contains(document.activeElement)&&document.activeElement.id;
    makerBox.innerHTML=makerShown=html;
    if(focused)document.getElementById(focused)?.focus({preventScroll:true});
  }
  if(!makerBox.open){document.body.append(makerBox);makerBox.showModal()}
  if(makerPhase!==C.maker){makerPhase=C.maker;makerBox.scrollTop=0;$('#maker-title',makerBox).focus({preventScroll:true})}
  tick();
}
Object.assign(AC,{
  makerClose(){C.maker='';draw()},
  makerEdit(){C.maker='';draw();up('co')},
  makerPublish(){C.maker='';draw();return AC.pub()},
  makerAgain(){C.maker='';if(C.res)return AC.adj();return AC.gen()},
  async makerExample(){
    const from=preparedRole();
    if(C.ex!=null)await AC.ready();
    else{
      const {id,...c}=from;
      goC({res:{...c,...(C.source?{src:C.source.src,role:C.source.role,place:C.source.place}:{}),mats:c.mats.map(m=>({...m})),qs:[...c.qs],hours:C.hours,days:C.days},ck:0,gw:0});
    }
    preparedDrafts.add(C.res);C.maker='ready';draw();
  }
});
makerBox.addEventListener('click',e=>{const x=e.target.closest('button');if(x&&!x.disabled)AC[x.dataset.a]?.(x.dataset.v)});
// Escape cancels the run, and leaves a finished draft open in the editor.
makerBox.addEventListener('cancel',e=>{e.preventDefault();C.maker==='working'?AC.stop():AC.makerEdit()});
