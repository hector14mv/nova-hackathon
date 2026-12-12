// Only references are stored in the application. Binary content never enters the shared store.
const savingMedia=new WeakSet();
const extensions={allFormats:['pdf','zip'],pdfFile:['pdf'],zipFile:['zip'],webLink:[]};
const allowsLink=c=>['allFormats','webLink'].includes(settings(c).format);
const validWork=(c,m)=>!!(allowsLink(c)&&safeSite(m.link)||m.file&&extensions[settings(c).format].includes(m.file.ext));
const mustFilm=(c,i)=>!i||settings(c).answers==='videoReply';
const answered=(c,m,i)=>!!(m.ans[i]?.v||!mustFilm(c,i)&&L(m.ans[i]?.t).trim());
const expired=m=>Date.now()>=m.end;
// A stale local reference after storage eviction must never count as a submission.
async function checkSavedMedia(c,m){
  savingMedia.add(m);draw();
  try{
    if(m.file){
      const blob=await idb('readonly',s=>s.get(m.file.key));
      if(!blob?.size){delete m.file;m.step=1;throw Error('Missing work')}
      await checkWork(blob,c);
    }
    for(const [i,a] of m.ans.entries()){
      if(!a?.v)continue;
      const blob=await idb('readonly',s=>s.get(a.v));
      if(!blob?.size||!blob.type.startsWith('video/')){
        delete a.v;m.qi=i;throw Error('Missing recording');
      }
    }
    return true;
  }catch{U.msg='lostMedia';keepMe();return false}
  finally{savingMedia.delete(m);draw()}
}
function workAccess(s){
  const file=s.id===sidOf(s.role)&&apps[s.role]?.done&&apps[s.role].file;
  const url=safeSite(s.link),type=evidenceType(by(s.role)),demo=type==='codeCheck'&&safeSite(s.demo);
  const openLabel=type==='codeCheck'?'openRepo':type==='goMarket'?'openDeck':'openDemo';
  return `${url?`<p><a class="openwork" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t(openLabel)} ↗ · ${esc(new URL(url).hostname)}</a></p>`:''}
    ${demo?`<p><a class="openwork" href="${esc(demo)}" target="_blank" rel="noopener noreferrer">${t('launchDemo')} ↗ · ${esc(new URL(demo).hostname)}</a></p>`:''}
    ${file?`<p>${file.ext==='pdf'?`<button class="go" data-download="${esc(s.role)}" data-preview>${t('pdfView')} ↗</button>`:''}<button class="line" data-download="${esc(s.role)}">${t('downloadWork')} · ${esc(file.name)}</button></p>`:''}`;
}
async function downloadWork(id,x){
  const file=apps[id]?.file;
  if(!file)return;
  try{
    const blob=await idb('readonly',s=>s.get(file.key));
    if(!blob)throw Error('Missing local file');
    if('preview' in x.dataset&&file.ext==='pdf'){
      const url=URL.createObjectURL(new Blob([blob],{type:'application/pdf'}));
      const link=document.createElement('a');
      link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),120000);
    }else await save(file.name,new Uint8Array(await blob.arrayBuffer()));
  }catch{x.textContent=t('storageError')}
}
function deliveryForm(c,m){
  const cfg=settings(c),ext=extensions[cfg.format],label=({software:'describeSoftware',pitchSales:'describeSales',campaign:'describeMarketing'})[cfg.kind]||'fb';
  return `<div class="attach form"><strong>${t(cfg.format)}</strong>
    ${allowsLink(c)?`<div><label for="m-link">${t(cfg.kind==='software'?'codeURL':evidenceType(c)==='goMarket'?'gtmURL':'fl')}</label><input type="text" inputmode="url" id="m-link" maxlength="400" data-m="link" placeholder="https://" value="${esc(m.link)}"></div>`:''}
    ${ext.length?`<div class="row"><label class="file">${t('uploadWork')} · ${ext.join(' / ').toUpperCase()}<input type="file" id="artifact" accept="${ext.map(x=>'.'+x).join(',')}" ${savingMedia.has(m)?'disabled':''}></label>
    ${m.file?`<b>${esc(m.file.name)}</b>${btn('removefile','removeFile','line','',savingMedia.has(m))}`:''}</div>`:''}
    <p class="hint">${t(savingMedia.has(m)?'workingFile':'localFiles')}</p></div>
    ${evidenceForm(c,m)}<div><label for="m-built">${t(evidenceType(c)?'fb':label)}</label><textarea id="m-built" data-m="built" maxlength="4000">${esc(L(m.built))}</textarea></div>`;
}
function videoForm(c,m){
  const i=m.qi,a=m.ans[i]||{},u=a.v&&video(a.v),busy=savingMedia.has(m),required=mustFilm(c,i);
  const policy=settings(c).policy;
  return `<div class="two"><div class="bib">
    <p>${i+1} ${t('of')} ${m.qs.length}</p><h2 tabindex="-1" id="theq">${esc(L(m.qs[i]))}</h2>
    <p>${!i?t('walkthroughTitle'):i<m.own?`${t('qfrom')} ${esc(c.co)}`:t('fromex')}</p>
    <p>${t('tl')}</p><div class="clock" data-left></div></div>
    <div class="sheet form"><h1>${t('h3')}</h1>
    <strong>${t(required?'requiredClip':'flexReply')} · ${t(policy)}</strong>
    ${u?`<div class="stage"><video src="${esc(u)}" controls playsinline></video></div>`:''}
    <div class="row">
      ${policy==='uploadOnly'?'':btn('record',a.v?'recordAgain':'rec',a.v?'line':'go','',busy)}
      ${policy==='cameraOnly'?'':`<label class="file">${t('up')}<input type="file" id="up" data-vid accept="video/*" ${busy?'disabled':''}></label>`}
    </div>
    <p class="hint">${t(busy?'workingFile':'localFiles')}</p>
    <div><label for="m-say">${t(required?'optionalNotes':'writ')}</label><textarea id="m-say" data-say maxlength="4000">${esc(L(a.t))}</textarea></div>
    ${i===m.qs.length-1?`<p class="hint">${t('scoreSubmission')}</p>`:''}
    ${msg(U)}<div class="row">${btn('next',i===m.qs.length-1?'fin':'nx','go','',busy||expired(m)||!answered(c,m,i))}
    ${required?'':btn('sim','usex','line')}${btn('previous',i?'prevQuestion':'backWork','line','',busy)}</div></div></div>`;
}
async function checkWork(f,c){
  const ext=f.name.split('.').pop().toLowerCase();
  if(!extensions[settings(c).format].includes(ext)||f.size>25*1024**2)throw Error('badFile');
  const bytes=new Uint8Array(await f.slice(0,5).arrayBuffer());
  const magic=ext==='pdf'?[37,80,68,70,45]:bytes[2]===5?[80,75,5,6]:[80,75,3,4];
  if(!magic.every((n,i)=>n===bytes[i]))throw Error('badFile');
  return {ext,name:f.name};
}
function playable(f,recorded){
  return new Promise((resolve,reject)=>{
    const el=document.createElement('video'),url=URL.createObjectURL(f);
    const timer=setTimeout(()=>finish(false),12000);
    function finish(ok){
      clearTimeout(timer);el.onerror=el.onloadeddata=el.onseeked=null;
      el.removeAttribute('src');el.load();URL.revokeObjectURL(url);
      if(ok)resolve();else reject(Error('badClip'));
    }
    const valid=()=>el.videoWidth>0&&el.duration>0&&el.duration<=180.5;
    el.onerror=()=>finish(false);
    el.onloadeddata=()=>{
      // MediaRecorder can emit WebM without a duration header.
      if(el.duration===Infinity&&!recorded){el.onseeked=()=>finish(valid());el.currentTime=1e7}
      else finish(valid()||recorded&&el.videoWidth>0&&el.duration===Infinity);
    };
    el.muted=true;el.playsInline=true;el.preload='auto';el.src=url;
  });
}
async function addMedia(f,kind,recorded=false){
  const id=U.app,c=by(id),m=apps[id],i=m?.qi;
  if(!m||m.done||savingMedia.has(m)||expired(m))return;
  const clip=kind==='clip';
  if(clip&&(m.step!==2||settings(c).policy===(recorded?'uploadOnly':'cameraOnly')))return;
  savingMedia.add(m);U.msg='';draw();
  try{
    let file;
    if(clip){
      if(!f.type.startsWith('video/')||f.size>100*1024**2||!f.size)throw Error('badClip');
      await playable(f,recorded);
    }else file=await checkWork(f,c);
    const previous=clip?m.ans[i]?.v:m.file?.key;
    const key=await keepVideo(f,clip);
    if(m!==apps[id]||m.done){await discardMedia(key);return}
    if(clip)m.ans[i]={...m.ans[i],v:key};
    else m.file={...file,key};
    keepMe();
    await discardMedia(previous);
  }catch(e){if(id===U.app)U.msg=['badClip','badFile'].includes(e.message)?e.message:'storageError'}
  finally{savingMedia.delete(m);draw()}
}
async function recordClip(){
  const id=U.app,m=apps[id];
  if(!m||m.step!==2||expired(m)||savingMedia.has(m)||settings(by(id)).policy==='uploadOnly')return;
  const modal=document.createElement('dialog');
  modal.className='capture';
  modal.innerHTML=`<h2>${t('requiredClip')}</h2><p>${esc(L(m.qs[m.qi]))}</p>
    <video muted autoplay playsinline></video><output>${t('cameraWait')}</output>
    <div class="row"><button id="capture-start" class="go" disabled>${t('recordStart')}</button>
    <button id="capture-stop" hidden>${t('recordStop')}</button><button id="capture-cancel">${t('discard')}</button></div>`;
  document.body.append(modal);modal.showModal();
  const start=$('#capture-start',modal),stop=$('#capture-stop',modal),counter=$('output',modal);
  let stream,rec,timer,closed=false;
  const release=()=>stream?.getTracks().forEach(x=>x.stop());
  function close(){
    closed=true;clearInterval(timer);
    if(rec?.state==='recording')rec.stop();
    release();modal.close();modal.remove();
    removeEventListener('pagehide',close);removeEventListener('hashchange',close);
  }
  function fail(){close();U.msg='cameraError';draw()}
  addEventListener('pagehide',close);addEventListener('hashchange',close);
  modal.oncancel=close;$('#capture-cancel',modal).onclick=close;
  try{
    if(!window.MediaRecorder)throw Error('MediaRecorder');
    stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user'},audio:true});
    if(closed){release();return}
    $('video',modal).srcObject=stream;
    rec=new MediaRecorder(stream,{videoBitsPerSecond:1800000});
    const chunks=[];
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    rec.onerror=fail;
    rec.onstop=()=>{
      if(closed)return;
      close();
      if(id===U.app&&m===apps[id])addMedia(new Blob(chunks,{type:rec.mimeType}),'clip',true);
    };
    counter.textContent='0:00 / 3:00';start.disabled=false;
    start.onclick=()=>{
      try{rec.start()}catch{fail();return}
      start.hidden=true;stop.hidden=false;stop.focus();
      const since=performance.now();
      timer=setInterval(()=>{
        const n=Math.floor((performance.now()-since)/1000);
        counter.textContent=`● ${Math.floor(n/60)}:${String(n%60).padStart(2,'0')} / 3:00`;
        if(n>=180||expired(m))stop.click();
      },250);
    };
    stop.onclick=()=>{stop.disabled=true;clearInterval(timer);if(rec.state==='recording')rec.stop();release()};
  }catch{if(!closed)fail()}
}
