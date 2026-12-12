// A disposable presentation of one real application flow. No profile, uploads or messages leave this tab.
const pitch={side:'me',busy:false,custom:false};
const pitchCase=completedCases.find(x=>x.key==='activation');
const pitchRole=()=>by(pitchCase.role);
const pitchSubmission=()=>all('subs')[sidOf(pitchCase.role)];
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
  const progress=['pitchStepCV','pitchStepJob','pitchStepWork','pitchStepReview','pitchStepChat'];
  return `<header class="pitchHeader">
    <div class="pitchLogo">${wordmark}</div>
    <ol>${progress.map((label,i)=>`<li ${i===step?'aria-current="step"':''} class="${i<step?'past':''}">
      <span>${i<step?icon('check'):i+1}</span>${t(label)}</li>`).join('')}</ol>
    <div class="pitchTools">${themeSwitch()}<button data-lang="${lang==='es'?'en':'es'}">${lang==='es'?'EN':'ES'}</button>
      ${step?`<button aria-label="${t('pitchStartAgain')}" title="${t('pitchStartAgain')}" data-pitch="restart">${icon('refresh')}</button>`:''}
      <button data-go="home">${t('exit')}</button></div>
  </header>`;
}
function pitchIntro(){
  return `<div class="pitchIntro">
    <div class="pitchEntry">
      <div class="kicker">${icon('prof')}${t('pitchCandidate')}</div>
      <h1>${t('pitchIntro')}</h1>
      <p>${t('pitchLead')}</p>
      <div class="row">${pitchUpload('cv','pitchUpload','.pdf')}${pitchButton('sample','pitchFixture','line')}</div>
      ${msg(U)}<small>${t('pitchOnly')}</small>
    </div>
    <div class="pitchArt">
      <div class="pitchSky" aria-hidden="true">${clouds}${clouds}${skyline}</div>
      <div class="pitchDoc">
        <div class="docTop"><div><b>Lucía Vega</b><span>Product Data Analyst</span></div>
          <div class="pitchBars" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
        <div class="docLines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="pitchDocTools"><span>CV-Lucia-Vega.pdf</span>${pitchButton('download','pitchDownload','line','download')}</div>
      </div>
    </div>
  </div>`;
}
function pitchOpening(c){
  const fit=matchRole(c,me),profile=me.career;
  return `<div class="pitchMatch">
    <aside class="pitchPanel pitchPerson">
      <div class="kicker">${icon('mine')}${t('pitchFrom')}</div>
      <div class="pitchName"><span class="portrait" aria-hidden="true">LV</span><div><h2>${esc(me.name)}</h2><p>${esc(profile.title)}</p></div></div>
      <p>${esc(profile.bio)}</p>
      <div class="pitchHistory">${profile.experience.map(item=>`<div><b>${esc(item.org)}</b>
        <p>${esc(item.title)}</p><small>${esc(item.period)}</small></div>`).join('')}</div>
    </aside>
    <section class="pitchPanel pitchMatchJob">
      <div class="kicker">${icon('spark')}${t('pitchYourRole')}</div>
      ${pitchRoleMark(c,true)}
      <p>${esc(L(c.about))} <a href="${esc(c.src)}" target="_blank" rel="noopener noreferrer">${t('pitchLink')} ↗</a></p>
      <div class="pitchMatches"><strong>${t('pitchMatched')}</strong>${careerChips(fit.tags.map(tagL))}</div>
      <div class="pitchProblem"><h2>${esc(L(c.title))}</h2><p>${esc(L(c.task))}</p>
        <small>${t('pitchEffort')}</small></div>
      <div class="pitchBegin">${pitchButton('start','pitchStart','go','next')}<small>${t('pitchVerify')}</small></div>
    </section>
  </div>`;
}
function pitchExperiment(c){
  const [,control,variant]=L(pitchCase.content).split('\n').map(line=>line.split(','));
  const format=n=>Number(n).toLocaleString(lang==='es'?'es-ES':'en-GB');
  return `<section class="pitchPanel pitchExperiment">
    ${pitchRoleMark(c)}<h1>${t('pitchHeading')}</h1>
    <p>${t('pitchTask')}</p>
    <table aria-label="${t('pitchLabel')}"><thead><tr>
      <th>${t('pitchDataset')}</th><th>${t('pitchCurrent')}</th><th>${t('pitchVariant')}</th></tr></thead>
      <tbody>${['pitchInstalls','pitchActive','pitchPaid'].map((k,i)=>`<tr><th scope="row">${t(k)}</th>
        <td>${format(control[i+1])}</td><td>${format(variant[i+1])}</td></tr>`).join('')}</tbody></table>
    <div class="pitchAside">${t('pitchSource')}</div>
  </section>`;
}
function pitchWork(c,m){
  const u=m.ans[0]?.v&&video(m.ans[0].v);
  const clipLabel=()=>pitchUpload('video',u?'pitchReplace':'pitchChoose','video/*');
  return `<div class="pitchWork">${pitchExperiment(c)}
    <section class="pitchPanel pitchPackage">
      <div class="kicker">${icon('mine')}${t('pitchApplication')}</div>
      ${u?`<div class="packageFile"><span>${icon('mine')}${t('pitchFile')}</span>${pitchButton('memo','pdfView','line')}</div>
        <div class="stage"><video aria-label="${t('pitchClip')}" src="${esc(u)}" controls playsinline preload="metadata"></video></div>
        <div class="pitchVideoTools"><small>${pitch.custom?esc(pitch.custom):t('pitchClipNote')}</small>${clipLabel()}</div>
        <details class="pitchAnswer"><summary>${t('pitchQuestion')}</summary>
          <b>${esc(L(c.qs[0]))}</b><p>${esc(L(m.ans[1]?.t))}</p></details>
        <div class="pitchBegin">${pitchButton('send','pitchSend','go','send',!!U.msg)}<small>${icon('check')}${t('pitchAttached')}</small></div>`:
        `<h2>${t('project')}</h2><div class="pitchChecklist">
          ${['pitchAttached','pitchFile','pitchClip'].map(k=>`<p>${icon(k==='pitchClip'?'play':k==='pitchFile'?'mine':'prof')}${t(k)}</p>`).join('')}
        </div><div class="pitchActions">${pitchButton('prepare','pitchPack','go','next')}${clipLabel()}</div>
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
  if(company)content=`<div class="pitchReview"><div class="pitchCompany">${pitchRoleMark(c)}<small>${t('pitchCompany')}</small></div>${review(s,c)}</div>`;
  else if(s)content=pitchInbox(c,s);
  else if(m)content=pitchWork(c,m);
  else content=me.registered?pitchOpening(c):pitchIntro();
  return `<div class="pitch">${pitchHeader(step)}<main tabindex="-1">${content}</main>
    <footer><span>${t('pitchDemoNote')}</span><span>${t('pitchLocal')}</span></footer></div>`;
}
async function preparePitch(c,m,clip){
  if(!m.file){
    const sample=startupWork[c.id];
    Object.assign(m,{built:b(...T.pitchDecision),cut:sample[1],attach:true,cvName:me.name,cvText:me.cvText});
    await addMedia(new File([bundledPDF('memo')],'Decision-Lucia-Vega.pdf',{type:'application/pdf'}),'file');
    if(!m.file)return;
  }
  if(m.step===1)await AU.submit();
  if(!m.videoFlow)return;
  const file=clip||new File([caseBytes(pitchCase.key+'-'+lang)],'activation-'+lang+'.mp4',{type:'video/mp4'});
  await addMedia(file,'clip');
  if(U.msg||!m.ans[0]?.v)return;
  pitch.custom=clip?.name||'';
  m.ans[0].t=clip?'':b(...['es','en'].map(l=>pitchCase.steps.map(([,text])=>text[l]).join(' ')));
  m.ans[1]={t:startupWork[c.id][2],s:1};
}
async function pitchAction(action,file){
  if(!rehearsing||pitch.busy)return;
  if(action==='restart'){location.reload();return}
  if(action==='download')return save('CV-Lucia-Vega.pdf',bundledPDF('cv'));
  const c=pitchRole(),m=apps[c.id],s=pitchSubmission();
  if(action==='memo')return downloadWork(c.id,{dataset:{preview:''}});
  pitch.busy=true;U.msg='';
  try{
    if(action==='cv'||action==='sample'){
      const pdf=file||new File([bundledPDF('cv')],'CV-Lucia-Vega.pdf',{type:'application/pdf'});
      if(!await matchesCV(pdf)){U.msg='pitchWrong';return}
      localProfile(rehearsalDocs.text);
      me.name=cvDisplayName(me.cvText);me.registered=true;U.msg='';
    }else if(action==='start'&&me.registered){
      await verification('me',me.id,'simulate');
      await AU.start(c.id);
    }else if((action==='prepare'||action==='clip')&&m&&!m.done){
      await preparePitch(c,m,file);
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
    }else $('[role=alert]',P.me)?.scrollIntoView({block:'nearest'});
  }
}
