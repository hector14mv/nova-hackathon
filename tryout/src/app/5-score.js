// Scores, leaderboard and feedback, shared by both platforms.
// Claude scores the written work only (never the name or résumé). Without Claude, a quick estimate fills in and says so.
const workText=s=>[L(s.head),L(s.built),L(s.cut),...s.qa.map(q=>L(q[1]))].filter(Boolean).join('\n');
const estimates=new Map();
function scoreOf(s){
  const c=by(s.role),cr=critOf(c);
  if(s.score&&s.score.pts.length===cr.length)return s.score;
  const k=JSON.stringify([s.id,cr.length,workText(s).length]);
  if(!estimates.has(k))estimates.set(k,localScore(cr,workText(s)));
  return estimates.get(k);
}
// Ranked list of one role: best total first, earlier submission wins a tie.
function board(rid){
  // equal totals share a rank, as in 1, 2, 2, 4
  const l=subsOf(rid).map(s=>({s,sc:scoreOf(s)})).sort((a,z)=>z.sc.total-a.sc.total||a.s.at-z.s.at);
  return l.map((x,i)=>({...x,rank:l.findIndex(y=>y.sc.total===x.sc.total)+1}));
}
const rankOf=s=>board(s.role).find(x=>x.s.id===s.id);
const finished=s=>s.qa.length>0&&s.qa.every((q,i)=>L(q[1]).trim()||s.vids[i]);
const scoring=new Set();
async function scoreSub(id){
  const s=all('subs')[id],c=s&&by(s.role);if(!c||scoring.has(id))return false;
  scoring.add(id);draw();
  const cr=critOf(c),v=cleanScore(await ask('score',{role:L(c.role),task:L(c.task),criteria:cr.map(L),work:workText(s)}),cr.length,workText(s));
  scoring.delete(id);
  if(v)put('subs',id,{score:v});else draw();
  return !!v;
}
// Pieces of interface
const srcMark=sc=>`<span class="src-${sc.k}">${sc.k==='ai'?'✦ '+t('byClaude'):sc.k==='demo'?'◆ '+t('byDemo'):'≈ '+t('byLocal')}</span>`;
const pbar=(p,max=10)=>`<span class="pbar" aria-hidden="true"><i style="width:${Math.round(p/max*100)}%"></i></span>`;
const totalChip=sc=>`<b class="total"><span>${sc.total}</span><small>/100</small></b>`;
function criteriaList(sc,c){
  return `<ol class="crit">${critOf(c).map((x,i)=>{const [n,ck]=critParts(x),q=L(sc.q?.[i]);return`<li><div><span>${esc(n)}</span><b>${sc.pts[i]}<small>/10</small></b></div>${ck?`<p class="check">${esc(ck)}</p>`:''}${pbar(sc.pts[i])}${q?`<blockquote class="quote"><small>${t('fromWork')}</small>${esc(q)}</blockquote>`:''}${L(sc.why[i])?`<p class="${q?'':'noq'}">${esc(L(sc.why[i]))}</p>`:`<p class="noq">${t('noQuote')}</p>`}</li>`}).join('')}</ol>`;
}
// Top three, second-first-third like a podium; bib numbers only
function podium(b,meId,side){
  const t3=b.slice(0,3);if(t3.length<3)return '';
  return `<ol class="podium" aria-label="${t('podiumH')}">${[1,0,2].map(i=>{const x=t3[i];return`<li class="p${i+1} ${x.s.id===meId?'you':''}">${i?'':'<span class="medal" aria-hidden="true">👑</span>'}
    <b class="pbib">${x.s.id===meId?`▶ ${t('you')} · `:''}${t('bibn')} ${esc(x.s.n)}</b>${i?'':`<small class="leader">${t('leader')}</small>`}
    ${totalChip(x.sc)}${side==='co'?`<small>${esc(L(x.s.head))}</small>`:''}<span class="step" aria-hidden="true">${x.rank}</span></li>`}).join('')}</ol>`;
}
// How the score is made, in three steps
const howScore=()=>`<details class="how"><summary>${t('howH')}</summary><ol>${[1,2,3].map(i=>`<li><b>${t('how'+i)}</b><p>${t('how'+i+'p')}</p></li>`).join('')}</ol></details>`;
// What the company sees inside one submission
function scorePanel(s,c){
  const sc=scoreOf(s),r=rankOf(s),n=subsOf(c.id).length,busy=scoring.has(s.id);
  return `<div class="scorecard"><div class="scorehead"><div><h2>${t('scoreH')}</h2><p class="hint">${srcMark(sc)} · ${t('rankN').replace('{r}',r.rank).replace('{n}',n)}</p></div>${totalChip(sc)}</div>
    ${criteriaList(sc,c)}${L(sc.sum)?`<p class="hint">${esc(L(sc.sum))}</p>`:''}
    ${sc.k==='ai'?'':btn('rescore',busy?'scoring':'rescore','line',s.id,busy)}${msg(C)}<small class="hint">${t('scoreFair')}</small></div>`;
}
// What the candidate sees: their points, why, one thing to try next time, and the leaderboard by bib number
function feedback(s){
  const c=by(s.role),sc=scoreOf(s),b=board(s.role),me=b.find(x=>x.s.id===s.id),n=b.length,top=Math.max(1,Math.ceil(me.rank/n*100));
  const mi=b.indexOf(me),near=b.map((x,i)=>({...x,i})).filter(x=>x.i<5||Math.abs(x.i-mi)<=1);
  const row=x=>`<li ${x.s.id===s.id?'class="you" aria-current="true"':''}><span class="rk">${x.rank}</span><span>${x.s.id===s.id?`▶ <b>${t('you')}</b> · `:''}${t('bibn')} ${esc(x.s.n)}</span>${pbar(x.sc.total,100)}<b>${x.sc.total}</b></li>`;
  return `<div class="feedback" id="feedback"><div class="scorehead"><div><h2>${t('fbH')}</h2><p class="hint">${srcMark(sc)}</p></div>${totalChip(sc)}</div>
    <p class="place"><b>${t('rankN').replace('{r}',me.rank).replace('{n}',n)}</b>${n>4?` · ${t('topPct').replace('{p}',top)}`:''}</p>
    ${criteriaList(sc,c)}
    ${L(sc.tip)?`<div class="tip"><h3>${t('tipH')}</h3><p>${esc(L(sc.tip))}</p></div>`:''}
    ${scoring.has(s.id)?`<p class="hint" role="status">${t('scoring')}</p>`:''}
    <h3>${t('boardH')}</h3>${podium(b,s.id,'me')}<ol class="miniboard">${near.map((x,i)=>(i&&x.i-near[i-1].i>1?'<li class="gap" aria-hidden="true">⋯</li>':'')+row(x)).join('')}</ol>
    <p class="hint">${t('boardNote')}</p>${howScore()}</div>`;
}

// Company leaderboard: every submission to one role, blind, with filters, shortlist and a side-by-side compare
function rankView(){
  const rolesHere=mineOf(C.ws).filter(r=>subsOf(r.id).length);
  if(!rolesHere.length)return top(t('rankS'),t('rankNone'));
  const c=rolesHere.find(x=>x.id===C.rid)||rolesHere.sort((a,z)=>subsOf(z.id).length-subsOf(a.id).length)[0];C.rid=c.id;
  const cr=critOf(c),all=board(c.id),R=C.rk||={min:0,star:0,done:0,sort:'total',more:0};
  const key=R.sort==='total'?x=>x.sc.total:R.sort==='new'?x=>x.s.at:x=>x.sc.pts[+R.sort]*1000+x.sc.total;
  const list=all.filter(x=>x.sc.total>=R.min&&(!R.star||x.s.star)&&(!R.done||finished(x.s))).sort((a,z)=>key(z)-key(a)||a.rank-z.rank);
  const shown=R.more?list:list.slice(0,20),stars=all.filter(x=>x.s.star),med=all.length?all.map(x=>x.sc.total).sort((a,z)=>a-z)[Math.floor(all.length/2)]:0;
  const buckets=Array.from({length:10},(_,i)=>all.filter(x=>Math.min(9,Math.floor(x.sc.total/10))===i).length),hi=Math.max(1,...buckets);
  const ai=all.filter(x=>x.sc.k==='ai').length,est=all.filter(x=>x.sc.k==='local').length,busy=all.some(x=>scoring.has(x.s.id));
  const name=s=>s.acc?esc(displayName(s)):`${t('bibn')} ${esc(s.n)}`;
  const row=x=>`<li class="${x.s.star?'starred':''}"><span class="rk">${x.rank}</span>
    <div class="who"><b>${name(x.s)}</b><small>${esc(L(x.s.head))}</small><small class="flags">${srcMark(x.sc)}${finished(x.s)?'':' · '+t('noVideo')}${x.s.st?' · '+t('st'+x.s.st):''}</small></div>
    <div class="cells">${cr.map((k,i)=>`<span title="${esc(L(k))}"><em>${esc(critParts(k)[0])}</em>${pbar(x.sc.pts[i])}<b>${x.sc.pts[i]}</b></span>`).join('')}</div>
    ${totalChip(x.sc)}
    <div class="row"><button id="star${esc(x.s.id)}" data-a="star" data-v="${esc(x.s.id)}" ${press(x.s.star)} aria-label="${t('shortlist')}: ${t('bibn')} ${esc(x.s.n)}">${x.s.star?'★':'☆'}<span>${t(x.s.star?'shortlisted':'shortlist')}</span></button>
    <button id="exp${esc(x.s.id)}" class="line" data-a="exp" data-v="${esc(x.s.id)}" aria-expanded="${!!C.exp?.[x.s.id]}">${C.exp?.[x.s.id]?'▴':'▾'} ${t('whyPts')}</button>
    <button id="open${esc(x.s.id)}" class="line" data-a="openrank" data-v="${esc(x.s.id)}">${t('openSub')}</button></div>
    ${C.exp?.[x.s.id]?`<div class="rowwhy">${criteriaList(x.sc,c)}${L(x.sc.sum)?`<p class="hint">${esc(L(x.sc.sum))}</p>`:''}</div>`:''}</li>`;
  const cmp=C.cmp&&stars.length>=2?`<section class="compare" id="compare"><div class="top"><div><h2>${t('cmpH')}</h2><p>${t('cmpP')}</p></div>${btn('cmpclose','close','line')}</div>
    <div class="cmpgrid" style="--n:${Math.min(3,stars.length)}">${stars.slice(0,3).map(x=>`<article><p class="hint">${t('bibn')} ${esc(x.s.n)} · #${x.rank}</p><h3>${esc(L(x.s.head))}</h3>${totalChip(x.sc)}<p>${esc(L(x.s.built))}</p>${criteriaList(x.sc,c)}${btn('openrank','openSub','go',x.s.id)}</article>`).join('')}</div></section>`:'';
  return top(t('rankS'),t('rankP').replace('{n}',all.length).replace('{c}',cr.length),`<div class="row">${est?btn('scoreall',busy?'scoring':'scoreall','go','',busy):''}</div>`)+
  `<div class="rankbar"><label for="rank-job">${t('roles')}</label><select id="rank-job">${rolesHere.map(r=>`<option value="${esc(r.id)}" ${r.id===c.id?'selected':''}>${esc(L(r.role))} · ${subsOf(r.id).length}</option>`).join('')}</select></div>
  <div class="rankstats"><div><b>${all.length}</b>${t('statSubs')}</div><div><b>${med}</b>${t('statMed')}</div><div><b>${list.length}</b>${t('statShown')}</div><div><b>${stars.length}</b>${t('statStar')}</div>
    <div class="histo" role="img" aria-label="${t('histo')}">${buckets.map((n,i)=>`<i class="${i*10+9<R.min?'out':''}" style="height:${Math.round(n/hi*100)}%"><span>${n||''}</span></i>`).join('')}<p><span>0</span><span>50</span><span>100</span></p></div></div>
  ${podium(all,null,'co')}${howScore()}
  <div class="rankfilters"><div><span class="lab">${t('minScore')}</span>${opts([0,50,60,70,80],R.min,'rkmin',n=>n?n+'+':t('allPeople'))}</div>
    <div><label for="rank-sort" class="lab">${t('sortBy')}</label><select id="rank-sort">${[['total',t('sortTotal')],...cr.map((k,i)=>[String(i),critParts(k)[0]]),['new',t('sortNew')]].map(([v,l])=>`<option value="${v}" ${R.sort===v?'selected':''}>${esc(l)}</option>`).join('')}</select></div>
    <div class="row"><button id="rkstar" data-a="rkstar" ${press(R.star)}>${R.star?'★':'☆'} ${t('onlyStar')}</button><button id="rkdone" data-a="rkdone" ${press(R.done)}>${R.done?'✓ ':''}${t('onlyDone')}</button>
    ${btn('compare','compare','line','',stars.length<2)}</div></div>
  <p class="hint">${t('blindNote')}${ai?'':' '+t('demoScores')}</p>${msg(C)}${cmp}
  ${list.length?`<ol class="ranking">${shown.map(row).join('')}</ol>${list.length>shown.length?`<div class="row" style="justify-content:center;margin-top:16px">${btn('rkmore','showAll','line')}</div>`:''}`:`<p class="note">${t('noResults')}</p>`}`;
}
