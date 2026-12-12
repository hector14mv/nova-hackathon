// The local simulation and the provider decision have separate trust paths.
let proofMode='loading';
const demoProofs=new Set(load('tryout-simulations',[]));
const proofStates=new Map();
const subjectKey=(side,id)=>JSON.stringify([side,id]);
const proofFor=(side,id)=>proofMode==='demo'&&demoProofs.has(subjectKey(side,id))?'approved':proofStates.get(subjectKey(side,id))||'unverified';
const proofLabel=()=>proofMode==='demo'?'simulatedOK':proofMode==='sandbox'?'sandboxOK':'verifiedOK';
const configReady=(async()=>{
  if(rehearsing||window.claude||location.protocol==='file:'){proofMode='demo';return}
  try{
    const r=await fetch('/api/verify',{signal:AbortSignal.timeout(6000)});
    const config=await r.json();
    proofMode=r.ok&&['demo','sandbox','live'].includes(config.mode)?config.mode:'disabled';
  }catch{proofMode='disabled'}
})();
async function verification(side,id,action){
  await configReady;
  if(proofMode==='disabled')return {state:'unavailable'};
  const key=subjectKey(side,id);
  if(proofMode==='demo'){
    if(action==='simulate'){demoProofs.add(key);saveL('tryout-simulations',[...demoProofs])}
    return {state:proofFor(side,id)};
  }
  try{
    const response=await fetch('/api/verify',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({kind:side==='co'?'business':'user',subject:id,action}),signal:AbortSignal.timeout(13000)});
    const result=await response.json();
    if(!response.ok||result.mode!==proofMode)throw Error('Verification');
    proofStates.set(key,result.state);return result;
  }catch{proofStates.delete(key);return {state:'unavailable'}}
}
const companyRecords=load('tryout-employers',[]);
const registered=(side,id)=>side==='me'?me.registered&&id===me.id:companyRecords.some(r=>r.company===id);
function statusControl(side,id){
  const ok=registered(side,id)&&proofFor(side,id)==='approved';
  return `<button data-join="open" class="proofBadge ${ok?'approved':''}">${ok?'✓ ':''}${t(ok?proofLabel():side==='co'?'verifyCo':'verifyMe')}</button>`;
}
async function allowAction(side,id){
  if(!registered(side,id)){beginRegistration(side,id);return false}
  const result=await verification(side,id,'check');
  if(result.state==='approved')return true;
  beginRegistration(side,id,false,result.state);
  return false;
}
function verificationStep(form,side){
  const demo=proofMode==='demo',ok=form.state==='approved',waiting=form.state==='pending';
  const notice={pending:'pendingCheck',declined:'checkDenied',mismatch:'wrongCompany',unavailable:'unavailableCheck'}[form.state];
  const open=form.url&&safeSite(form.url);
  const control=(key,label,style='go')=>joinButton(key,label,style,form.busy);
  return `<div class="form">
    <h2>${esc(side==='co'?form.company:me.name)}</h2>
    <p>${t(side==='co'?'verifyBusiness':'verifyPersonal')}</p>
    <div class="proofBox"><strong>${ok?'✓ '+t(proofLabel()):demo?t('demo'):'Didit'}</strong>
    <p>${t(proofMode==='disabled'?'unavailableCheck':proofMode==='loading'?'checkBusy':demo?'localSim':proofMode==='sandbox'?'diditTest':'diditLive')}</p></div>
    ${form.busy?`<p role="status">${t('checkBusy')}</p>`:notice?`<p role="status">${t(notice)}</p>`:''}
    ${ok?control('close',form.returnLabel):demo?control('simulate','verifySim'):['sandbox','live'].includes(proofMode)?
      `${open?`<p>${t('diditReturn')}</p><a class="provider" target="_blank" rel="noopener noreferrer" href="${esc(open)}">${t('diditOpen')} ↗</a>`:''}
      ${!waiting||!open?control('start','diditGo'):''}${control('check','checkNow','line')}`:''}
    ${ok?'':control('close',form.fromHome?'later':'gateBack','line')}
  </div>`;
}
