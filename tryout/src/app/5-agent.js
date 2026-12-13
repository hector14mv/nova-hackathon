// The generation agent runs on the server. This file reads its progress stream and shows what really happened.
const agentStages=['analyze','skills','materials','design','validate','criteria'];
const agentLabel={analyze:'agentAnalyze',skills:'agentSkills',materials:'agentMaterials',design:'agentDesign',validate:'agentValidate',criteria:'agentCriteria'};
// The offline file and the shared artifact have no agent server.
const hasAgent=()=>!window.claude&&/^https?:$/.test(location.protocol);
const newProgress=()=>({stage:'',seen:[],log:[]});
const agentRuns=new WeakMap();
const agentReason=code=>({offline:'agentOffline',no_credentials:'agentKey',timeout:'agentTimeout',bounds:'agentTimeout',limit:'agentLimit',
  cancelled:'agentStopped',not_validated:'agentInvalid'})[code]||'agentOff';
async function agentDraft(input,progress,{signal,onChange}={}){
  if(!hasAgent())throw {code:'offline'};
  let response;
  try{response=await fetch('/api/generate-tryout',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input),signal})}
  catch{throw {code:signal?.aborted?'cancelled':'http'}}
  if(!(response.headers.get('content-type')||'').includes('ndjson')){
    const {error}=await response.json().catch(()=>({}));
    throw {code:error||'http'};
  }
  const stream=response.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest='';
  try{
    for(;;){
      const {value,done}=await stream.read();
      if(done)throw {code:'http'};
      const lines=(rest+value).split('\n');
      rest=lines.pop();
      for(const event of lines.filter(Boolean).map(x=>JSON.parse(x))){
        if(event.type==='error')throw {code:event.code};
        if(event.type==='result'){
          if(!event.run?.live||!fixRole('draft',event.challenge))throw {code:'not_validated'};
          return {challenge:event.challenge,run:event.run};
        }
        if(event.type==='stage'&&agentStages.includes(event.stage)){
          progress.stage=event.stage;
          if(!progress.seen.includes(event.stage))progress.seen.push(event.stage);
        }
        if(event.type==='tool')progress.log.push(event);
        onChange?.();
      }
    }
  }catch(error){throw {code:signal?.aborted?'cancelled':error?.code||'http'}}
}
const agentStep=s=>`<li class="${s.ok?'':'retry'}">${icon(s.ok?'check':'refresh')}<span><code>${esc(s.tool)}</code> ${s.ok?'':`<b>${t('agentRejected')}</b> `}${esc(s.note)}</span></li>`;
function agentProgress(p,lines=2){
  return `<div class="agentRun"><ol>${agentStages.map(k=>{
    const now=p.stage===k,past=!now&&p.seen.includes(k);
    return `<li class="${now?'now':past?'past':''}" ${now?'aria-current="step"':''}>${past?icon('check'):'<i aria-hidden="true"></i>'}${t(agentLabel[k])}</li>`;
  }).join('')}</ol>${p.log.length?`<ul class="agentLog">${p.log.slice(-lines).map(agentStep).join('')}</ul>`:''}</div>`;
}
// Update the list in place, so the page does not replay its entrance on every event.
function refreshProgress(pane,progress){
  const node=$('.agentRun',P[pane]);
  if(node)node.outerHTML=agentProgress(progress);
}
function agentProof(run){
  if(!run)return '';
  return `<details class="agentProof"><summary>${icon('spark')}<span>${t('agentLive')} · ${esc(run.model)} · ${+run.seconds||0} s · ${arr(run.trace).length} ${t('agentCalls')}</span></summary>
    <p>${esc(run.decision)}</p><ul class="agentLog">${arr(run.trace).map(agentStep).join('')}</ul></details>`;
}
// A draft prepared by the agent for an MCP client opens in the same editor as any other.
async function openGenerated({challenge,run}){
  const c=fixRole('draft',challenge);
  if(!c||!run?.live)throw Error('Invalid draft');
  delete c.id;
  C.hours=c.hours;
  goC({v:'new',res:c,gw:0,mw:0,ck:c.code?1:0});
  agentRuns.set(c,run);
  if(c.code){c.check=await checkCode(c.code);C.ck=0}
  draw();
}

// Linking an assistant. The server keeps the role behind a one-time code that only this person sees.
const assistantLinks={co:null,me:null};
function assistantLink(side){
  if(!hasLocalMcp)return '';
  const link=assistantLinks[side],live=link?.code&&link.expires>Date.now();
  return `<div class="mcpBox" id="assistant-link"><b>${t('linkTitle')}</b><p>${t(side==='co'?'linkEmployer':'linkCandidate')}</p>
    ${live?`<p role="status">${t('linkSay')} <code class="linkCode">${esc(link.code.slice(0,4)+'-'+link.code.slice(4))}</code></p><p>${t('linkOnce')}</p>`:
      link?.error?`<p role="alert">${t('linkError')}</p>`:''}
    <div class="row">${btn('linkAssistant',live?'linkAgain':'linkGo','line')}</div></div>`;
}
async function linkAssistant(side){
  const subject=side==='co'?C.ws:me.id;
  if(!await allowAction(side,subject))return;
  try{
    const response=await fetch('/api/verify/link',{method:'POST',headers:{'content-type':'application/json','x-tryout-local':'1'},
      body:JSON.stringify({role:side==='co'?'employer':'candidate',subject}),signal:AbortSignal.timeout(13000)});
    if(!response.ok)throw Error('Link');
    assistantLinks[side]=await response.json();
  }catch{assistantLinks[side]={error:true}}
  draw();
}
