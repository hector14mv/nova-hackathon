// Pieces both platforms use.
const t=k=>T[k][lang=='es'?0:1],L=v=>v&&typeof v=='object'?v[lang]??'':v??'';
const quo=x=>lang=='es'?`«${x}»`:`“${x}”`;
const press=x=>`aria-pressed="${!!x}"`,btn=(a,k,cls='',v='',dis='')=>`<button id="${a}${esc(v)}" class="${cls}" data-a="${a}" data-v="${esc(v)}" ${dis?'disabled':''}>${t(k)}</button>`;
const opts=(l,cur,a,f)=>`<div class="opts">${l.map(n=>`<button id="${a}${n}" data-a="${a}" data-v="${n}" ${press(cur==n)}>${f(n)}</button>`).join('')}</div>`;
const who=c=>esc([c.co,L(c.role)].filter(Boolean).join(', ')),tagL=k=>TAG[k]?L(TAG[k]):k;
const top=(h,p,x='')=>`<div class="top"><div><h1>${h}</h1>${p?`<p>${p}</p>`:''}</div>${x}</div>`;
const bibIn=(c,company=false)=>`<h2>${esc(L(c.title))}</h2><p>${esc(L(c.task))}</p>${L(c.deliver)?`<p><b>${t('deliver')}:</b> ${esc(L(c.deliver))}</p>`:''}<div class="facts"><div><b>${durationLabel(challengeHours(c),lang)}</b>${t('max')}</div>${c.src?`<div><b>${t('demo')}</b><a href="${esc(c.src)}" target="_blank" rel="noopener">${t('seejob')}</a></div></div><p class="src">${t('demop')}</p>`:`${company?`<div><b>${c.days} ${t('d')}</b>${t('rep')}</div>`:''}</div>`}`;
const bibTop=c=>`<p style="margin:0 0 10px;font-weight:600">${who(c)}</p>${bibIn(c,true)}`,bib=(c,id='')=>`<div class="bib" ${id?`id="${id}"`:''}>${bibTop(c)}</div>`;
const art2=m=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(screenSvg(m,lang));
const files=c=>[...c.mats,...(c.code?[...c.code.files,c.code.test].map(f=>({...f,kind:'doc'})):[])],body=m=>m.base64?Uint8Array.from(atob(m.base64),x=>x.charCodeAt(0)):m.kind=='csv'?csv(m.spec):m.kind=='screen'?screenSvg(m,lang):L(m.text);
const file=(m,i)=>{const o=m.kind=='csv'&&build(m.spec);return`<div class="mat" ${i?'':'style="margin-top:10px"'}><div class="row" style="justify-content:space-between"><div><h3>${esc(m.name)}</h3>${o?`<p class="hint">${o.rows.length} ${t('rowsn')}, ${m.spec.columns.length} ${t('colsn')}. ${t('fake')}.</p>`:''}</div><div class="row">${m.kind=='screen'||m.base64?'':`<button id="cp${i}" class="line" data-a="copy" data-v="${i}">${t('copy')}</button>`}${canSave()?`<button id="dl${i}" class="line" data-a="down" data-v="${i}">${t('down')}</button>`:''}</div></div>
${m.base64?'':o?`<div class="scroll" tabindex="0" role="region" aria-label="${esc(m.name)}"><table><thead><tr>${m.spec.columns.map(x=>`<th scope="col">${esc(x.name)}</th>`).join('')}</tr></thead><tbody>${o.rows.slice(0,6).map(r=>`<tr>${r.map(v=>`<td class="n">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:m.kind=='screen'?`<img class="scr" src="${art2(m)}" alt="${esc((m.blocks||[]).map(x=>L(x.text)).join('. '))}">`:`<pre tabindex="0">${esc(L(m.text))}</pre>`}</div>`};
const mats=c=>{const l=files(c);return l.length?`<div><h2>${t('mats')}</h2>${l.map(file).join('')}</div>`:''};
const look=(c,k)=>c.look.length?`<div><h2>${t(k)}</h2><ul class="look">${c.look.map(x=>`<li>${esc(L(x))}</li>`).join('')}</ul></div>`:'';
const msg=S=>S.msg?`<p class="note" role="alert">${t(S.msg)}</p>`:'';
const mini=n=>`<span class="mini">${esc(n)}</span>`,badge=n=>n?`<b class="badge">${n}</b>`:'';
const demoNote=c=>c?.src?`<p class="hint">${t('demoend')} ${esc(c.co)}.</p>`:'';
// the conversation, seen from one side
const thread=(s,c,side)=>`<div class="thread">${s.msgs.map(m=>`<p class="${m.by==side?'own':''}"><b>${m.by==side?t('you'):m.by=='co'?esc(c.co):esc(displayName(s))}</b>${esc(L(m.t))}</p>`).join('')}</div>`;
const area=(id,label,v,rows=3)=>`<div><label for="${id}">${t(label)}</label><textarea id="${id}" data-s="${id}" rows="${rows}">${esc(L(v))}</textarea></div>`;
const work=(s,mine)=>`<div class="work ${s.art==null?'one':''}">${s.art==null?'':art(s.art)}<div><h2>${esc(L(s.head))}</h2><p>${esc(L(s.built))}</p>${L(s.cut)?`<h3>${t(mine?'leftme':'left')}</h3><p style="margin-top:4px">${esc(L(s.cut))}</p>`:''}${workAccess(s)}${evidenceView(s)}</div></div>`;
// who still has something to read: each side remembers the last state it saw
const seen=load('tryout-seen',{co:{},me:{}}),sig=s=>s.st*1000+s.acc*500+s.msgs.length,news=(side,s)=>(side=='me'?s.st>0:s.st===1)&&s.msgs.at(-1)?.by!=side&&(seen[side][s.id]||0)<sig(s);
const see=(side,s)=>{if((seen[side][s.id]||0)<sig(s)){seen[side][s.id]=sig(s);saveL('tryout-seen',seen)}};
const shell=(nav,cur,tools,ws,main)=>`<div class="shell"><div class="logo">${wordmark}</div><div class="ws">${ws}</div><nav class="nav">${nav.map(([k,n,h])=>`<button id="v-${k}" data-view="${k}" ${k==cur?'aria-current="page"':''}>${icon(k)}<span>${t(n)}</span>${badge(h)}</button>`).join('')}</nav><div class="tools">${themeSwitch()}<div class="seg" role="group" aria-label="Idioma / Language"><button id="l-es" data-lang="es" lang="es" aria-label="Español" ${press(lang=='es')}>ES</button><button id="l-en" data-lang="en" lang="en" aria-label="English" ${press(lang=='en')}>EN</button></div><button id="exit" data-go="home">${t('exit')}</button></div><main>${main}<p class="foot">${t('foot')} ${t(db?'shared':'locals')}</p></main></div>`;
