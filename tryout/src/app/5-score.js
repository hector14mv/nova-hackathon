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
  // every rank is unique: on equal totals the earlier submission goes first
  const l=subsOf(rid).map(s=>({s,sc:scoreOf(s)})).sort((a,z)=>z.sc.total-a.sc.total||a.s.at-z.s.at);
  return l.map((x,i)=>({...x,rank:i+1}));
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
// One score out of 10 everywhere, with one decimal so close submissions do not look tied (8.4, 8.2).
const tenth=total=>{const v=Math.max(1,Math.min(10,(+total||0)/10)),x=v===10?'10':v.toFixed(1);return lang=='es'?x.replace('.',','):x};
const totalChip=sc=>`<b class="total"><span>${tenth(sc.total)}</span><small>/10</small></b>`;
// What the person missed: Claude's own line, or else the criteria that scored under 5
function missedOf(sc,c){
  if(L(sc.miss))return L(sc.miss);
  const all=critOf(c).map((k,i)=>{const [n,ck]=critParts(k);return[ck?`${n} (${ck.charAt(0).toLowerCase()+ck.slice(1)})`:n,sc.pts[i]]}).sort((a,z)=>a[1]-z[1]),low=all.filter(x=>x[1]<5).map(x=>x[0]);
  const top=low.length?low.slice(0,2):all[0]&&all[0][1]<8?[all[0][0]]:[];
  return top.join('; ');
}
const missLine=(sc,c)=>{const m=missedOf(sc,c);return`<p class="missed ${m?'':'none'}"><b>${t('missedH')}</b> ${m?esc(m):t('missedNone')}</p>`};
const whyBox=(sc,c)=>`<details class="whybox"><summary>${t('whyScore')}</summary>${criteriaList(sc,c)}</details>`;
function criteriaList(sc,c){
  return `<ol class="crit">${critOf(c).map((x,i)=>{const [n,ck]=critParts(x),q=L(sc.q?.[i]);return`<li><div><span>${esc(n)}</span><b>${sc.pts[i]}<small>/10</small></b></div>${ck?`<p class="check">${esc(ck)}</p>`:''}${pbar(sc.pts[i])}${q?`<blockquote class="quote"><small>${t('fromWork')}</small>${esc(q)}</blockquote>`:''}${L(sc.why[i])?`<p class="${q?'':'noq'}">${esc(L(sc.why[i]))}</p>`:`<p class="noq">${t('noQuote')}</p>`}</li>`}).join('')}</ol>`;
}
// What the company sees inside one submission
function scorePanel(s,c){
  const sc=scoreOf(s),r=rankOf(s),n=subsOf(c.id).length,busy=scoring.has(s.id);
  return `<div class="scorecard"><div class="scorehead"><div><h2>${t('scoreH')}</h2><p class="hint">${srcMark(sc)} · ${t('rankN').replace('{r}',r.rank).replace('{n}',n)}</p></div>${totalChip(sc)}</div>
    ${missLine(sc,c)}${whyBox(sc,c)}
    ${sc.k==='ai'?'':btn('rescore',busy?'scoring':'rescore','line',s.id,busy)}${msg(C)}<small class="hint">${t('scoreFair')}</small></div>`;
}
// What the candidate sees: their points, why, one thing to try next time, and the leaderboard by bib number
function feedback(s){
  const c=by(s.role),sc=scoreOf(s),b=board(s.role),me=b.find(x=>x.s.id===s.id),n=b.length,top=Math.max(1,Math.ceil(me.rank/n*100));
  const mi=b.indexOf(me),near=b.map((x,i)=>({...x,i})).filter(x=>x.i<5||Math.abs(x.i-mi)<=1);
  const row=x=>`<li ${x.s.id===s.id?'class="you" aria-current="true"':''}><span class="rk">${x.rank}</span><span>${x.s.id===s.id?`▶ <b>${t('you')}</b> · `:''}${t('bibn')} ${esc(x.s.n)}</span><b>${tenth(x.sc.total)}/10</b></li>`;
  return `<div class="feedback" id="feedback"><div class="scorehead"><div><h2>${t('fbH')}</h2><p class="hint">${srcMark(sc)}</p></div>${totalChip(sc)}</div>
    <p class="place"><b>${t('rankN').replace('{r}',me.rank).replace('{n}',n)}</b>${n>4&&top<=50?` · ${t('topPct').replace('{p}',top)}`:''}</p>
    ${missLine(sc,c)}
    ${L(sc.tip)?`<div class="tip"><h3>${t('tipH')}</h3><p>${esc(L(sc.tip))}</p></div>`:''}
    ${scoring.has(s.id)?`<p class="hint" role="status">${t('scoring')}</p>`:''}
    ${whyBox(sc,c)}
    <h3>${t('boardH')}</h3><ol class="miniboard">${near.map((x,i)=>(i&&x.i-near[i-1].i>1?'<li class="gap" aria-hidden="true">⋯</li>':'')+row(x)).join('')}</ol>
    <p class="hint">${t('boardNote')}</p></div>`;
}

// Company leaderboard: every submission to one role, blind. One score out of 10 and what each person missed.
function rankView(){
  const rolesHere=mineOf(C.ws).filter(r=>subsOf(r.id).length);
  if(!rolesHere.length)return top(t('rankS'),t('rankNone'));
  const c=rolesHere.find(x=>x.id===C.rid)||rolesHere.sort((a,z)=>subsOf(z.id).length-subsOf(a.id).length)[0];C.rid=c.id;
  const R=C.rk||={star:0,more:0},all=board(c.id),list=all.filter(x=>!R.star||x.s.star),shown=R.more?list:list.slice(0,20);
  const ai=all.filter(x=>x.sc.k==='ai').length,est=all.filter(x=>x.sc.k==='local').length,busy=all.some(x=>scoring.has(x.s.id));
  const name=s=>s.acc?esc(displayName(s)):`${t('bibn')} ${esc(s.n)}`;
  const medal=r=>r<=3?' r'+r:'';
  const row=x=>`<li class="${x.s.star?'starred':''}${medal(x.rank)}"><span class="rk">${x.rank}</span>
    <div class="who"><b>${name(x.s)}</b><small>${esc(L(x.s.head))}</small>${missLine(x.sc,c)}${(f=>f.length?`<small class="flags">${f.join(' · ')}</small>`:'')([x.sc.k==='demo'?'':srcMark(x.sc),finished(x.s)?'':t('noVideo'),x.s.st?t('st'+x.s.st):''].filter(Boolean))}</div>
    ${totalChip(x.sc)}
    <div class="row"><button id="star${esc(x.s.id)}" data-a="star" data-v="${esc(x.s.id)}" ${press(x.s.star)} aria-label="${t('shortlist')}: ${t('bibn')} ${esc(x.s.n)}">${x.s.star?'★':'☆'}<span>${t(x.s.star?'shortlisted':'shortlist')}</span></button>
    <button id="exp${esc(x.s.id)}" class="line" data-a="exp" data-v="${esc(x.s.id)}" aria-expanded="${!!C.exp?.[x.s.id]}">${C.exp?.[x.s.id]?'▴':'▾'} ${t('whyPts')}</button>
    <button id="open${esc(x.s.id)}" class="go" data-a="openrank" data-v="${esc(x.s.id)}">${t('openSub')}</button></div>
    ${C.exp?.[x.s.id]?`<div class="rowwhy">${criteriaList(x.sc,c)}</div>`:''}</li>`;
  const podium=R.star||all.length<3?'':`<h2 class="podiumh">${t('podiumH')}</h2><ol class="podium" aria-label="${t('podiumH')}">${all.slice(0,3).map((x,i)=>`<li class="p${i+1}${medal(x.rank)}"><span class="medal" aria-hidden="true">${x.rank}</span>
    <button class="pbib" data-a="openrank" data-v="${esc(x.s.id)}" aria-label="${t('openSub')}: ${name(x.s)}, ${t('rankN').replace('{r}',x.rank).replace('{n}',all.length)}">${name(x.s)}</button>${totalChip(x.sc)}
    ${i===0?`<small class="leader">${t('leader')}</small>`:`<small>${esc(L(x.s.head))}</small>`}<span class="step" aria-hidden="true"></span></li>`).join('')}</ol>`;
  return top(t('rankS'),t('rankP').replace('{n}',all.length),`<div class="row">${est?btn('scoreall',busy?'scoring':'scoreall','go','',busy):''}</div>`)+
  `<div class="rankbar"><label for="rank-job">${t('roles')}</label><select id="rank-job">${rolesHere.map(r=>`<option value="${esc(r.id)}" ${r.id===c.id?'selected':''}>${esc(L(r.role))} · ${subsOf(r.id).length}</option>`).join('')}</select>
    <button id="rkstar" data-a="rkstar" ${press(R.star)}>${R.star?'★':'☆'} ${t('onlyStar')}</button></div>
  <p class="hint">${t('blindNote')}${ai?'':' '+t('demoScores')}</p>${msg(C)}
  ${podium}${list.length?`<ol class="ranking simple">${shown.map(row).join('')}</ol>${list.length>shown.length?`<div class="row" style="justify-content:center;margin-top:16px">${btn('rkmore','showAll','line')}</div>`:''}`:`<p class="note">${t('noResults')}</p>`}`;
}
