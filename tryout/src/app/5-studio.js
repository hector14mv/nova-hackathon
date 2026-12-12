// A small illustrated studio. The same portraits identify people in the roster.
function person(n){
  const first=n==='07',last=n==='19',man=n==='12'||n==='24';
  const skin=first?'#efad82':man?'#bd7957':'#f6c399',hair=n==='24'?'#773727':first?'#502c32':man?'#242337':'#2f263a';
  const wall=n==='24'?'#99bcdf':first?'#f4c782':man?'#88caba':'#c6b6ed',shirt=n==='24'?'#93362d':first?'#415bdd':man?'#1e4758':'#a03e54';
  return `<svg viewBox="0 0 640 360" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <rect width="640" height="360" fill="${wall}"/>
    <path d="M0 0h220L0 270zm255 0h55L15 360H0v-50z" fill="#fff" opacity=".19"/>
    <path fill="#342e42" opacity=".12" d="M428 0H640V360H230z"/>
    <path d="M0 306h640v54H0z" fill="#624035"/>
    <g transform="translate(434 46)">
      <rect x="7" y="7" width="126" height="146" fill="#442342" opacity=".14"/>
      <rect width="126" height="146" rx="2" fill="#46393f"/><rect x="5" y="5" width="116" height="136" fill="#fff3dc"/>
      <circle cx="73" cy="50" r="26" fill="#f68351"/><path d="M17 117l35-62 57 62" fill="#508688"/><path d="M39 117l46-39 24 24v15" fill="#243d55"/>
    </g>
    <path d="M493 301h147v59H493z" fill="#926353"/><path d="M510 301v-14h102v14" fill="#304963"/><path d="M521 286v-12h110v12" fill="#faf2d9"/>
    <path d="M555 274l-4-40h47l-5 40" fill="#fff1d2"/><path d="M574 237q-48-15-39-39 28-2 39 39-2-45 18-51 8 25-18 51 24-33 42-19-9 22-42 19" fill="#37765b"/>
    <g transform="translate(89 248)"><path d="M0 0Q-94-35-75-110-24-99 0 0M5 0Q3-132 57-122 61-58 5 0M-5-7Q-44-133-18-159 24-142-5-7" fill="#286354"/><path d="M0 0Q-98-3-88-54-43-51 0 0M0 0Q32-90 85-65 64-12 0 0" fill="#418661"/><path d="M-39-7h78L28 58h-56" fill="#d26949"/><path d="M-44-9h88V4h-88" fill="#f19769"/></g>
    <rect x="197" y="189" width="246" height="260" rx="60" fill="#2c3041"/>
    <g class="speaker">
      ${first?`<path fill="${hair}" d="M236 125C229 7 384-16 402 113l25 191H213Z"/>`:last?`<circle cx="326" cy="58" r="51" fill="${hair}"/>`:''}
      <path d="M152 382Q164 283 219 265L301 234H339L421 265Q476 283 488 382" fill="${shirt}"/>
      <path d="M197 360l15-47 8 47m209 0-5-50 22 50" fill="#161436" opacity=".22"/>
      <path d="M288 188h64l5 56Q320 300 283 244Z" fill="${skin}"/>
      <path d="M288 194h64l2 31q-34 40-68 1" fill="#783631" opacity=".3"/>
      <path d="M272 248Q320 316 368 248" fill="none" stroke="#fff" stroke-opacity=".44" stroke-width="6"/>
      <g class="head">
        <ellipse cx="320" cy="120" rx="83" ry="87" fill="${hair}"/>
        <g fill="${skin}"><ellipse cx="246" cy="151" rx="15" ry="22"/><ellipse cx="394" cy="151" rx="15" ry="22"/>
        <path d="M249 124Q249 59 320 60T391 124L386 170Q382 214 340 231Q320 240 300 231Q258 214 254 170Z"/></g>
        <path d="M246 152Q210 26 319 29Q426 25 395 152L380 113Q${first?'335 108 303 69Q293 99 259 112':man?'364 76 351 89Q302 104 263 93':'334 103 321 65Q302 102 259 115'}Z" fill="${hair}"/>
        ${man?`<path fill="${hair}" d="M251 144q14 55 38 44 31-13 62 0 24 11 38-44-3 93-69 94t-69-94"/><ellipse fill="${skin}" cx="320" cy="201" rx="28" ry="14"/>`:`<g fill="#ffe38b"><circle cx="244" cy="173" r="6"/><circle cx="396" cy="173" r="6"/></g>`}
        <path d="M275 127q13-9 28-3m34 0q15-6 28 3" fill="none" stroke="${hair}" stroke-width="7" stroke-linecap="round"/>
        <g class="eyes" fill="#221d2a"><ellipse cx="291" cy="148" rx="6" ry="9"/><ellipse cx="349" cy="148" rx="6" ry="9"/><g fill="white"><circle cx="293" cy="145" r="2"/><circle cx="351" cy="145" r="2"/></g></g>
        ${last||man?`<path d="M261 136h49v14a24 22 0 0 1-49 0zm69 0h49v14a24 22 0 0 1-49 0zm-20 8q10-6 20 0" stroke="#262436" stroke-width="4" fill="none"/>`:''}
        <path d="M317 149l-6 25q8 6 16 0" stroke="#944b40" stroke-width="3" opacity=".6" fill="none"/>
        <g class="mouth"><path d="M299 194q21 6 42 0-21 24-42 0" fill="#692c32"/><path d="M304 196q16 4 32 0-16 10-32 0" fill="white"/></g>
      </g>
    </g></svg>`;
}
const icons={
 portfolio:'M3 7V5a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v11H3Z M3 10h18',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 exportFile:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 upload:'M4 15v5h16v-5M12 16V4M6 10l6-6 6 6',
 download:'M4 15v5h16v-5M12 4v12M6 10l6 6 6-6',
 paper:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
 duplicate:'M9 9h11v12H9z M5 15H3V3h11v2',
 trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
 coffee:'M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 10h2a3 3 0 0 1 0 6h-2M6 3v2m4-2v2m4-2v2',
 location:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 filters:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
 minus:'M5 12h14',fit:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 cross:'M6 6l12 12M6 18 18 6',
 bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z',
 connect:'M3 20v-1a6 6 0 0 1 12 0v1M9 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M19 8v6m-3-3h6',
 chat:'M21 11a9 8 0 0 1-9 8q-2 0-4-.7L3 21l1.5-5A9 8 0 1 1 21 11Z',
 edit:'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
 refresh:'M20 5v6h-6M4 19v-6h6M5 8a8 8 0 0 1 15 3M4 13a8 8 0 0 0 15 3',
 send:'M3 4l18 8-18 8 3-8zM6 12h14',more:'M5 12h.2M12 12h.2M19 12h.2',
 check:'M4 12l5 5L20 6',find:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6',
 home:'M3 10l9-7 9 7v11h-7v-7h-4v7H3z',roles:'M3 7h18v14H3z M9 7V3h6v4M3 12h18m-10 0v2h2v-2',
 new:'M12 4v16M4 12h16',ppl:'M4 21v-2a6 6 0 0 1 12 0v2M10 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M17 4q6 4 0 7m1 3q4 1 4 7',
 prof:'M4 21a8 7 0 0 1 16 0M12 3a5 5 0 1 1 0 10 5 5 0 1 1 0-10',
 feed:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M16 8l-3 5-5 3 3-5z',
 mine:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',spark:'M10 4q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9M19 2v6m-3-3h6',
 next:'M9 5l7 7-7 7',back:'M19 12H5m7-7-7 7 7 7',play:'M7 4v16l13-8z',pause:'M8 5v14m8-14v14'
};
const icon=k=>`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[k==='net'?'ppl':k]}"/></svg>`;
function stage(s){
  const sample=sampleOf(s),k=s.vids[C.cur],u=!sample&&k&&video(k),a=L(s.qa[C.cur]?.[1]);
  const clip=sample&&SEED.subs[s.id].n+lang+C.cur;
  const voiced=clip&&clips[clip]&&a===L(SEED.subs[s.id].qa[C.cur]?.[1]);
  const media=voiced?`<div class="stage studio">
      ${person(SEED.subs[s.id].n)}<audio preload="metadata" data-clip="${clip}"></audio>
      <span class="voice-label">${t('demoVoice')}</span>
      <button id="play" data-a="play" aria-label="${t('play')}">${icon('play')}</button>
      <div class="transport"><input id="seek" type="range" min="0" max="1000" value="0" aria-label="${t('seek')}"><output>0:00</output></div>
    </div>`:u?`<div class="stage"><video src="${u}" controls playsinline></video></div>`:k?`<p class="note">${t('noVid')}</p>`:'';
  if(rehearsing)return media+(a?`<details class="pitchAnswer"><summary>${t('caseTranscript')}</summary><p>${esc(a)}</p></details>`:'');
  return media+`<div class="transcript"><b>${esc(L(s.qa[C.cur]?.[0]))}</b><p>${esc(a)}</p></div>`;
}
function bindPlayer(){
  const audio=$('#co audio[data-clip]');
  if(!audio)return;
  const box=audio.parentElement,play=$('#play',box),seek=$('#seek',box);
  audio.src='data:audio/mpeg;base64,'+clips[audio.dataset.clip];
  const sync=()=>{
    const active=!audio.paused;
    box.classList.toggle('speaking',active);
    cancelAnimationFrame(frame);
    if(active)frame=requestAnimationFrame(animate);
    else mouth.style.transform='';
    play.innerHTML=icon(active?'pause':'play');
    play.setAttribute('aria-label',t(active?'pause':'play'));
  };
  let frame;
  const mouth=$('.mouth',box);
  function animate(){
    if(audio.paused||!audio.isConnected){mouth.style.transform='';return}
    const level=parseInt(levels[audio.dataset.clip][Math.floor(audio.currentTime*25)]||'0',16);
    mouth.style.transform='scaleY('+(0.22+level/8)+')';
    frame=requestAnimationFrame(animate);
  }
  audio.onplay=audio.onpause=sync;
  audio.onerror=()=>{$('.voice-label',box).textContent=t('failedAudio')};
  audio.onloadedmetadata=audio.ontimeupdate=()=>{
    const sec=Math.floor(audio.currentTime);
    seek.value=1000*audio.currentTime/(audio.duration||1);
    $('output',box).textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  };
  seek.oninput=()=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*seek.value/1000};
}
function toggleAnswer(){
  const audio=$('#co audio');
  if(audio.paused)audio.play().catch(()=>audio.onerror());
  else audio.pause();
}
