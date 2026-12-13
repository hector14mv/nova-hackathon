// A disposable presentation of one real application flow. No profile, uploads or messages leave this tab.
const pitch={side:'co',phase:'brief',busy:false,custom:'',recorded:false,draft:null,run:null,fallback:'',progress:null,ctl:null};
const pitchRole=()=>by('bcn');
const pitchSubmission=()=>all('subs')[sidOf(pitchRole().id)];
const pitchButton=(action,label,style='go',mark='',disabled=false)=>
 `<button type="button" class="${style}" data-pitch="${action}" ${pitch.busy||disabled?'disabled':''}>${t(label)}${mark?icon(mark):''}</button>`;
function pitchUpload(id,key,accept){
  return `<label class="file pitchUpload">${icon('upload')}${t(key)}<input type="file" id="pitch-${id}" accept="${accept}" ${pitch.busy?'disabled':''}></label>`;
}
function pitchRoleMark(c,large=false){
  return `<div class="pitchJob ${large?'large':''}">${companyMark(c)}<div>
    <strong>${esc(c.co)} · ${esc(placeOf(c))}</strong>
    ${large?`<h1>${esc(L(c.role))}</h1>`:`<span>${esc(L(c.role))}</span>`}
  </div></div>`;
}
function pitchHeader(step){
  const progress=['pitchCreate','pitchStepCV','pitchStepJob','pitchStepWork','pitchStepReview','pitchStepChat'];
  return `<header class="pitchHeader">
    <div class="pitchLogo">${wordmark}</div>
    <ol>${progress.map((label,i)=>`<li ${i===step?'aria-current="step"':''} class="${i<step?'past':''}">
      <span>${i<step?icon('check'):i+1}</span>${t(label)}</li>`).join('')}</ol>
    <div class="pitchTools">${themeSwitch()}<button data-lang="${lang==='es'?'en':'es'}">${lang==='es'?'EN':'ES'}</button>
      ${step?`<button aria-label="${t('pitchStartAgain')}" title="${t('pitchStartAgain')}" data-pitch="restart">${icon('refresh')}</button>`:''}
      <button data-go="home">${t('exit')}</button></div>
  </header>`;
}
// The guided posting. The server adds the fixed clinic pilot that the sample memo and video describe.
const pitchPosting=c=>L(employers[c.co].about)+'\n\n'+L(jobsInfo[c.id][1]);
async function pitchGenerate(c){
  const started=Date.now();
  Object.assign(pitch,{phase:'working',draft:null,run:null,fallback:'',progress:newProgress(),ctl:new AbortController()});
  draw();
  try{
    const {challenge,run}=await agentDraft({company:c.co,role:L(c.role),jobDescription:pitchPosting(c),language:lang,
      timeLimitHours:c.hours,scenario:'prosper-pilot'},pitch.progress,{signal:pitch.ctl.signal,onChange:()=>refreshProgress('co',pitch.progress)});
    const {title,task,deliver,look,qs,tags,guide,competencies}=challenge;
    Object.assign(pitch,{draft:{title,task,deliver,look,qs,tags,guide,competencies},run});
  }catch(error){
    // Never present the prepared exercise as live output. The draft names the reason.
    pitch.fallback=agentReason(error?.code);
    pitch.phase='loadingExample';draw();
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,700-(Date.now()-started))));
  }
  pitch.ctl=null;pitch.phase='draft';
}
function pitchBuilder(c){
  const ready=pitch.phase==='draft';
  if(ready&&pitch.draft)c={...c,...pitch.draft};
  return `<div class="pitchBuilder">
    <section class="pitchPanel pitchBrief">
      <div class="kicker">${icon('mine')}${t('pitchBrief')}</div>
      ${pitchRoleMark(c,true)}
      ${pitchPosting(c).split('\n\n').map(p=>`<p>${esc(p)}</p>`).join('')}
      ${ready?`<div><small>${t('pitchSkills')}</small>${careerChips(c.tags.map(tagL))}</div>`:''}
      <a href="${esc(c.src)}" target="_blank" rel="noopener noreferrer">${t('pitchLink')} ↗</a>
    </section>
    <section class="pitchPanel pitchBuild ${ready?'ready':''}" aria-live="polite">
      ${ready?`<div class="kicker">${icon('check')}${t(pitch.run?'pitchReady':'pitchExample')}</div>
        ${pitch.run?agentProof(pitch.run):`<p class="agentNote" role="note">${t(pitch.fallback)} ${t('agentFallback')}</p>`}
        <h2>${esc(L(c.title))}</h2><p>${esc(L(c.task))}</p><p><strong>${esc(L(c.deliver))}</strong></p>
        <ul>${c.look.map(x=>`<li>${icon('check')}${esc(L(x))}</li>`).join('')}</ul>
        ${pitch.run?`<details class="agentProof"><summary><span>${t('agentMore')}</span></summary><p><b>${t('agentCompetencies')}:</b> ${esc(c.competencies.join(' · '))}</p>
          <p><b>${t('requiredClip')}:</b> ${esc(L(c.qs[0]))}</p><p><b>${t('agentFollow')}:</b> ${esc(c.guide.followups.join(' '))}</p></details>`:''}
        <div class="row">${pitchButton('publish','pitchPublish','go','next')}${pitch.run||!hasAgent()?'':pitchButton('generate','agentRetry','line','refresh')}</div>`:
        pitch.busy?`<div role="status"><div class="kicker">${icon('spark')}${t(pitch.phase==='working'?'agentWorking':'pitchExample')}</div>
          ${pitch.phase==='working'?`<h2>${t('agentTitle')}</h2>${agentProgress(pitch.progress)}<button type="button" class="line" data-pitch="example">${t('agentSkip')}</button>`:`<h2>${t('agentLoading')}</h2>`}</div>`:
        `<div class="kicker">${icon('spark')}${t('pitchCompany')}</div>
        <h2>${t('pitchBuild')}</h2><p>${t('pitchBuildLead')}</p>
        ${pitchButton('generate','pitchGenerate','go','spark')}
        <small>${t('pitchOther')}</small>`}
    </section>
  </div>`;
}
function pitchIntro(){
  return `<div class="pitchIntro">
    <div class="pitchEntry">
      <div class="kicker">${icon('prof')}${t('pitchCandidate')}</div>
      <h1>${t('pitchIntro')}</h1>
      <p>${t('pitchLead')}</p>
      <div class="row">${pitchUpload('cv','pitchUpload','.pdf,.docx,.txt,.md,.rtf')}${pitchButton('sample','pitchFixture','line')}</div>
      <small>${t('pitchOnly')}</small>
      <details class="pitchPaste"><summary>${t('pitchPaste')}</summary>
        <textarea id="pitch-text" aria-label="${t('pitchPaste')}" rows="4" maxlength="9000"></textarea>
        ${pitchButton('paste','pitchRead','line')}</details>
      ${pitch.busy?`<p role="status">${t('pitchReading')}</p>`:''}${msg(U)}
    </div>
    <div class="pitchArt">
      <div class="pitchDoc">
        <div class="pitchDocTools"><div class="docTop"><b>Lucía Vega</b><span>Product Data Analyst</span></div>
          ${pitchButton('download','pitchDownload','line','download')}</div>
      </div>
    </div>
  </div>`;
}
function pitchOpening(c){
  const fit=matchRole(c,me),profile=me.career;
  return `<div class="pitchMatch">
    <aside class="pitchPanel pitchPerson">
      <div class="kicker">${icon('mine')}${t('pitchFrom')}</div>
      <div class="pitchName"><span class="portrait" aria-hidden="true">${esc(me.name.split(/\s+/).slice(0,2).map(x=>x[0]).join(''))}</span><div>
        <label>${t('pitchName')}<input id="pitch-name" maxlength="64" value="${esc(me.name)}"></label><p>${esc(profile.title)}</p></div></div>
      <p>${esc(profile.bio)}</p>
      <div class="pitchHistory">${profile.experience.slice(0,2).map(item=>`<div><b>${esc(item.org)}</b>
        <p>${esc(item.title)}</p><small>${esc(item.period)}</small></div>`).join('')}</div>
    </aside>
    <section class="pitchPanel pitchMatchJob">
      <div class="kicker">${icon('spark')}${t('pitchYourRole')}</div>
      ${pitchRoleMark(c,true)}
      <p>${esc(L(jobsInfo[c.id][1]))} <a href="${esc(c.src)}" target="_blank" rel="noopener noreferrer">${t('pitchLink')} ↗</a></p>
      <div class="pitchMatches">${matchBreakdown(fit)}</div>
      <div class="pitchProblem">${challengeTiming(c)}</div>
      ${msg(U)}<div class="pitchBegin">${pitchButton('start','pitchStart','go','next')}<small>${t('pitchVerify')}</small></div>
    </section>
  </div>`;
}
function pitchExperiment(c){
  const rows=L(c.mats[1].text).trim().split('\n').slice(1).map(row=>row.split(','));
  return `<section class="pitchPanel pitchExperiment">
    ${pitchRoleMark(c)}<h1>${esc(L(c.title))}</h1>
    <p>${esc(L(c.task))}</p><p>${esc(L(c.deliver))}</p>
    <table aria-label="${t('pitchLabel')}"><thead><tr>
      <th>${t('pitchVisit')}</th><th>${t('pitchMissed')}</th><th>${t('pitchHandoffs')}</th></tr></thead>
      <tbody>${rows.map(([visit,channel,total,missed,handoffs])=>`<tr>
        <th scope="row">${t(visit==='first'?'pitchFirst':'pitchFollow')} · ${channel==='sms'?'SMS':t('pitchVoice')}</th>
        <td>${esc(missed)} / ${esc(total)}</td><td>${esc(handoffs)}</td></tr>`).join('')}</tbody></table>
    <div class="pitchAside">${esc(L(c.mats[0].text))}</div>
  </section>`;
}
function pitchWork(c,m){
  const u=m.ans[0]?.v&&video(m.ans[0].v);
  const clipLabel=()=>(canFilm()?pitchButton('camera',u?'pitchRecordAgain':'pitchRecord',u?'line':'go','play'):'')+(canShareScreen()?pitchButton('screen','screenRecord','line'):'')+pitchUpload('video',u?'pitchReplace':'pitchChoose','video/*');
  return `<div class="pitchWork">${pitchExperiment(c)}
    <section class="pitchPanel pitchPackage">
      <div class="kicker">${icon('mine')}${t('pitchApplication')}<span class="pitchTimer" data-left aria-label="${t('tl')}"></span></div>
      ${u?`<div class="packageFile"><span>${icon('mine')}${t('pitchFile')}</span>${pitchButton('memo','pdfView','line')}</div>
        <div class="stage"><video aria-label="${t('pitchClip')}" src="${esc(u)}" controls playsinline preload="metadata"></video></div>
        <div class="pitchVideoTools"><small>${pitch.custom?esc(pitch.recorded?t('pitchMine'):pitch.custom):t('pitchClipNote')}</small>${clipLabel()}</div>
        <details class="pitchAnswer"><summary>${t('pitchQuestion')}</summary>
          <b>${esc(L(c.qs[0]))}</b><p>${esc(L(m.ans[1]?.t))}</p></details>
        <div class="pitchBegin">${pitchButton('send','pitchSend','go','send',!!U.msg)}<small>${icon('check')}${t('pitchAttached')}</small></div>`:
        `<h2>${t('project')}</h2><div class="pitchChecklist">
          ${['pitchAttached','pitchFile','pitchClip'].map(k=>`<p>${icon(k==='pitchClip'?'play':k==='pitchFile'?'mine':'prof')}${t(k)}</p>`).join('')}
        </div><div class="pitchActions">${clipLabel()}${pitchButton('prepare','pitchPack',canFilm()?'line':'go')}</div>
        <small>${t('pitchFileRule')}</small>`}
      ${pitch.busy?`<p role="status">${t('pitchSending')}</p>`:''}${msg(U)}
      ${U.msg&&u?pitchButton('prepare','pitchRetry','line'):''}
    </section></div>`;
}
function pitchInbox(c,s){
  const invited=s.st===1;
  return `<div class="pitchInbox pitchPanel">
    ${pitchRoleMark(c)}
    <h1>${t(s.acc?'pitchAccepted':invited?'pitchMessage':'pitchSubmitted')}</h1>
    ${invited?thread(s,c,'me'):`<div class="pitchStamp">${icon('check')}${t('pitchAttached')} · ${t('pitchFile')} · ${t('pitchClip')}</div>`}
    ${!invited?pitchButton('review','pitchReview','go','next'):s.acc?
      pitchButton('restart','pitchStartAgain','line','refresh'):`<div class="form">${area('metxt','yourm',U.metxt??t('pitchConfirm'),3)}
      ${msg(U)}<div>${pitchButton('accept','pitchAccept','go','send')}</div></div>`}
  </div>`;
}
function pitchResponse(s){
  const [question,answer]=s.qa[1];
  return `<aside class="pitchResponse">
    <div class="kicker">${icon('chat')}${t('pitchQuestion')}</div>
    <h3>${esc(L(question))}</h3>
    <p>${esc(L(answer))}</p>
  </aside>`;
}
function pitchSent(s,c){
  return `<h3>${t('pitchSent')}</h3>${thread(s,c,'co')}${pitchButton('candidate','pitchAsCandidate','go','next')}`;
}
function pitchPage(){
  const c=pitchRole(),m=apps[c.id],s=pitchSubmission(),company=pitch.side==='co';
  const step=company?3:s?.st?4:m?2:me.registered?1:0;
  let content;
  const creating=company&&pitch.phase!=='published';
  if(creating)content=pitchBuilder(c);
  else if(company)content=`<div class="pitchReview"><div class="pitchCompany">${pitchRoleMark(c)}<small>${t('pitchCompany')}</small></div>${review(s,c)}</div>`;
  else if(s)content=pitchInbox(c,s);
  else if(m)content=pitchWork(c,m);
  else content=me.registered?pitchOpening(c):pitchIntro();
  return `<div class="pitch">${pitchHeader(creating?0:step+1)}<main tabindex="-1">${content}</main>
    <footer><span>${t('pitchDemoNote')}</span><span>${t('pitchLocal')}</span></footer></div>`;
}
async function preparePitch(c,m,clip,recorded){
  if(!m.file){
    const {built,cut}=SSUBS[0];
    Object.assign(m,{built,cut,attach:true,cvName:me.name,cvText:me.cvText});
    await addMedia(new File([bundledPDF('prosper'+lang)],'Decision-Prosper-AI.pdf',{type:'application/pdf'}),'file');
    if(!m.file)return;
  }
  if(m.step===1)await AU.submit();
  if(!m.videoFlow)return;
  const file=clip||new File([caseBytes('prosper-'+lang)],'prosper-'+lang+'.mp4',{type:'video/mp4'});
  await addMedia(file,'clip',recorded);
  if(U.msg||!m.ans[0]?.v)return;
  pitch.custom=clip?.name||'';pitch.recorded=!!recorded;
  m.ans[0].t=clip?'':b(...['es','en'].map(l=>SSUBS[0].qa.map(([,text])=>text[l]).join(' ')));
  m.ans[1]={t:SSUBS[0].qa[0][1],s:1};
  if(m.qs.length>2)m.ans[2]={t:SSUBS[0].cut,s:1};
}
// The guided run lives in memory. Ask before an accidental reload throws away somebody's own video.
addEventListener('beforeunload',e=>{if(rehearsing&&(pitch.custom||$('dialog.capture')))e.preventDefault()});
async function pitchAction(action,file){
  if(action==='example'){pitch.ctl?.abort();return}
  if(!rehearsing||pitch.busy)return;
  if(action==='restart'){pitch.custom='';location.reload();return}
  if(action==='download')return pitch.cv?save(pitch.cv.name,pitch.cv):save('CV-Lucia-Vega.pdf',bundledPDF('cv'));
  const c=pitchRole(),m=apps[c.id],s=pitchSubmission();
  if(action==='camera'||action==='screen')return recordClip(action==='screen'?'Screen':'');
  if(action==='memo')return downloadWork(c.id,{dataset:{preview:''}});
  pitch.busy=true;U.msg='';
  try{
    if(action==='generate'&&['brief','draft'].includes(pitch.phase)){
      await pitchGenerate(c);
    }else if(action==='publish'&&pitch.phase==='draft'){
      // Candidates get the exercise the employer reviewed. Rehearsal storage stays in memory.
      if(pitch.draft)put('roles',c.id,pitch.draft);
      pitch.phase='published';pitch.side='me';
    }else if(['cv','sample','paste'].includes(action)){
      const cv=action==='paste'?new File([$('#pitch-text',P.me).value],'CV.txt',{type:'text/plain'}):
        file||new File([bundledPDF('cv')],'CV-Lucia-Vega.pdf',{type:'application/pdf'});
      draw();
      try{localProfile(await readFile(cv))}catch{U.msg='pitchWrong';return}
      pitch.cv=cv;me.name=cvDisplayName(me.cvText)||'';me.registered=true;U.msg='';
    }else if(action==='start'&&me.registered){
      me.name=$('#pitch-name',P.me).value.trim();
      if(!me.name){U.msg='pitchNeedName';return}
      await verification('me',me.id,'simulate');
      await AU.start(c.id);
    }else if((action==='prepare'||action==='clip'||action==='recorded')&&m&&!m.done){
      await preparePitch(c,m,file,action==='recorded');
    }else if(action==='send'&&m&&!m.done){
      await finishSubmission(c.id,m,c);
    }else if(action==='review'&&s){
      Object.assign(C,{ws:c.co,v:'subs',rid:c.id,sid:s.id,cur:0,tab:'interview',mode:'',cotxt:''});
      pitch.side='co';
    }else if(action==='candidate'&&s?.st===1){
      U.sid=s.id;U.metxt=t('pitchConfirm');pitch.side='me';
    }else if(action==='accept'&&s?.st===1&&!s.acc){
      if(!$('#metxt',P.me)?.value.trim()){U.msg='pitchReplyMissing';return}
      AU.tell();
    }
  }catch{U.msg='storageError'}
  finally{
    pitch.busy=false;draw();
    if(!U.msg){
      up(pitch.side);$('main',P[pitch.side])?.focus({preventScroll:true});
      if(action==='generate')$('.pitchBuild',P.co)?.scrollIntoView({block:'nearest'});
    }else $('[role=alert]',P.me)?.scrollIntoView({block:'nearest'});
  }
}
