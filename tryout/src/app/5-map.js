// Fixed coordinates keep the demo's neighbourhoods stable while exploring profiles.
// Real links only come from the opt-in projection returned by the directory.
const mapSlots=[[95,94],[360,65],[677,94],[240,450],[516,78],[89,260],[560,183],
  [225,164],[556,440],[378,384],[215,318],[674,294],[87,424],[495,302]];
const sampleLinks=[[0,7],[0,5],[1,7],[1,4],[2,4],[2,6],[2,11],[3,10],[3,9],[3,12],[4,6],[5,7],
  [5,10],[5,12],[6,11],[6,13],[7,10],[8,11],[8,13],[8,9],[9,10],[9,13],[10,12]]
  .map(pair=>pair.map(i=>'demo'+i));
const mapTransform=()=>`translate(${U.mapX||0}px,${U.mapY||0}px) scale(${U.mapScale||1})`;
function resetMapView(){Object.assign(U,{mapX:0,mapY:0,mapScale:1})}
const mapActions={
  mapSelect(id,button){
    U.mapId=id;
    if(!button.classList.contains('mapNode'))resetMapView();
    draw();
    if(button.classList.contains('mapNode'))document.getElementById('node-'+id)?.focus({preventScroll:true});
  },
  mapZoom(v){
    if(+v===0)resetMapView();
    else U.mapScale=Math.max(.7,Math.min(2,(U.mapScale||1)+.2*Number(v)));
    draw();
  },
  mapTopics(){U.mapTopics=!U.mapTopics;draw()},
  mapSource(v){Object.assign(U,{mapLive:v==='live',mapId:null,mapQuery:'',mapPage:0});resetMapView();draw()},
  mapPage(v){U.mapPage=+v;U.mapId=null;resetMapView();draw()},
  mapClear(){U.mapId=null;U.mapQuery='';U.mapPage=0;resetMapView();draw();$('#map-query')?.focus()},
  locatePeer(id){
    Object.assign(U,{mapLive:!id.startsWith('demo'),mapId:id,mapQuery:'',mapPage:0});
    resetMapView();showPeople('map');
  }
};
document.addEventListener('pointerdown',event=>{
  const stage=event.target.closest('.mapStage');
  if(!stage||event.target.closest('button')||event.button!==0)return;
  const layer=stage.querySelector('.mapLayer'),{pointerId,clientX,clientY}=event;
  const x=U.mapX||0,y=U.mapY||0;
  stage.setPointerCapture(pointerId);
  stage.onpointermove=e=>{
    if(e.pointerId!==pointerId)return;
    const clampPan=(v,max)=>Math.min(max,Math.max(-max,v));
    U.mapX=clampPan(x+e.clientX-clientX,stage.clientWidth*.8);
    U.mapY=clampPan(y+e.clientY-clientY,stage.clientHeight*.8);
    layer.style.transform=mapTransform();
  };
  stage.onlostpointercapture=()=>{stage.onpointermove=null};
});
function peopleMap(matches){
  const live=onlineCards.length>0&&U.mapLive!==false;
  const pool=matches.filter(m=>!!m.person.sample!==live);
  const byId=new Map(pool.map(m=>[m.person.id,m]));
  const direct=id=>relation(id)?.status==='connected';
  const links=(live?liveLinks:sampleLinks).filter(([a,b])=>byId.has(a)&&byId.has(b));
  const neighbors=id=>links.filter(pair=>pair.includes(id)).map(([a,b])=>a===id?b:a);
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
  const q=normalize(U.mapQuery||'').trim();
  const found=pool.filter(({person:c})=>normalize([c.name,c.headline,...c.areas.map(t),...c.hobbies.map(t)].join(' ')).includes(q));
  const size=mapSlots.length,page=Math.min(U.mapPage||0,Math.max(0,Math.ceil(found.length/size)-1));
  const batch=found.slice(page*size,(page+1)*size);
  const selected=byId.get(U.mapId)||batch.find(m=>!direct(m.person.id)&&neighbors(m.person.id).some(direct))||batch[0];
  const id=selected?.person.id,adjacent=neighbors(id),mutual=adjacent.filter(direct);
  const pageIds=batch.map(m=>m.person.id);
  const visible=[...new Set([...pageIds,id,...mutual,...adjacent,...pool.filter(m=>direct(m.person.id)).map(m=>m.person.id)])].filter(Boolean).slice(0,size);
  if(id&&!visible.includes(id))visible[visible.length-1]=id;
  const locations=new Map([['me',[390,235]]]);
  const slots=[7,6,9,1,5,11,3,8,4,0,2,12,10,13];
  visible.forEach((key,i)=>locations.set(key,mapSlots[live?slots[i]:byId.get(key).person.index]));
  const wire=(a,b,kind)=>{
    if(!locations.has(a)||!locations.has(b))return '';
    const [x,y]=locations.get(a),[u,v]=locations.get(b);
    const active=(a===id||b===id||a==='me'&&mutual.includes(b));
    return `<line data-from="${a}" data-to="${b}" class="${kind} ${active?'pathOn':''}" x1="${x}" y1="${y}" x2="${u}" y2="${v}"/>`;
  };
  const node=key=>{
    const [x,y]=locations.get(key),self=key==='me',person=self?me.card:byId.get(key).person;
    const label=self?t('mapYou'):person.name;
    return `<button type="button" class="mapNode ${self?'mapMe':direct(key)?'mapFriend':''} ${q&&!pageIds.includes(key)&&!self?'mutedNode':''}"
      id="node-${key}" style="left:${x/7.8}%;top:${y/5.3}%" title="${esc(label)}" aria-label="${esc(label)}"
      ${self?'data-a="mapZoom" data-v="0"':`data-a="mapSelect" data-v="${key}" ${press(key===id)}`}>
      ${peerPortrait(person)}<b>${esc(label)}</b></button>`;
  };
  const zoom=(v,label,g)=>`<button data-a="mapZoom" data-v="${v}" title="${t(label)}" aria-label="${t(label)}">${icon(g)}</button>`;
  const linkButtons=keys=>keys.map(key=>{
    const c=byId.get(key).person;
    return `<button data-a="mapSelect" data-v="${key}">${peerPortrait(c)}<span>${esc(c.name)}</span>${icon('next')}</button>`;
  }).join('');
  const detail=()=>{
    const {person:c,shared}=selected,others=adjacent.filter(k=>!direct(k));
    return `<aside class="mapCard">
      <div class="mapCardHead">${peerPortrait(c)}<div><h2>${esc(c.name)}</h2><p>${esc(c.headline)}</p></div></div>
      <div class="memberActions">${memberActions(c,true)}</div>
      ${c.sample?`<p class="mapIntro">${t('intro'+c.index)}</p>`:''}
      ${interests(shared,'sharedTopics',true)}
      <div class="mapPeers"><h3>${t('mapMutual')} · ${mutual.length}</h3>
        ${mutual.length?linkButtons(mutual):`<p class="hint">${t('mapNoLink')}</p>`}
        ${others.length?`<h3>${t('mapOthers')}</h3>${linkButtons(others)}`:''}</div>
    </aside>`;
  };
  return `<div class="mapGrid">
    <section class="networkMap">
      <div class="mapTools">
        <div class="peopleSearch">${icon('find')}<input type="text" id="map-query" value="${esc(U.mapQuery||'')}" placeholder="${t('mapSearch')}" aria-label="${t('mapSearch')}">
          ${q?peopleButton('mapClear','peopleClear','cross','compactIcon'):''}</div>
        ${onlineCards.length?`<div class="mapSources">${['live','demo'].map(k=>`<button data-a="mapSource" data-v="${k}" ${press(live===(k==='live'))}>${t(k==='live'?'mapLive':'mapDemo')}</button>`).join('')}</div>`:`<span class="mapSample">${t('mapDemo')}</span>`}
      </div>
      ${selected?`<div class="mapStage">
        <div class="mapLayer" style="transform:${mapTransform()}">
          <svg aria-hidden="true" viewBox="0 0 780 530" preserveAspectRatio="none">
            ${links.map(([a,b])=>wire(a,b,'indirect')).join('')}
            ${visible.map(k=>direct(k)?wire('me',k,'direct'):U.mapTopics&&byId.get(k).shared.length?wire('me',k,'affinity'):'').join('')}
          </svg>
          ${[...locations.keys()].map(node).join('')}
        </div>
        <div class="mapZoom">${zoom(-1,'mapMinus','minus')}${zoom(1,'mapPlus','new')}${zoom(0,'mapFit','fit')}</div>
      </div>`:`<div class="socialEmpty">${t('peopleNoMatch')}</div>`}
      <div class="mapLegend"><span>${t('mapDirect')}</span><span>${t('mapSecond')}</span><span>${t('mapSelected')}</span><button aria-label="${t('mapTopicAction')}" data-a="mapTopics" ${press(U.mapTopics)}>${t('mapAffinity')}</button></div>
      ${found.length>size?`<div class="row">${btn('mapPage','mapPrevious','line',page-1,!page)}${page+1} / ${Math.ceil(found.length/size)}${btn('mapPage','mapMore','line',page+1,(page+1)*size>=found.length)}</div>`:''}
    </section>
    ${selected?detail():''}
    <p class="hint">${t('mapPan')} · ${t(live?'mapLiveNote':'mapExplain')}</p>
  </div>`;
}

// Inspect a neighbourhood on hover without replacing the selected profile.
document.addEventListener('pointerover',e=>{
  const layer=e.target.closest('.mapLayer');
  if(!layer)return;
  const key=e.target.closest('.mapNode')?.id.slice(5);
  if(layer.dataset.hovered===(key||''))return;
  layer.dataset.hovered=key||'';
  const near=new Set([key]);
  for(const line of layer.querySelectorAll('line')){
    const {from,to}=line.dataset;
    const linked=from===key||to===key;
    if(linked){near.add(from);near.add(to)}
    line.classList.toggle('mapFade',!!key&&!linked);
  }
  for(const node of layer.querySelectorAll('.mapNode'))node.classList.toggle('mapFade',!!key&&!near.has(node.id.slice(5)));
});
document.addEventListener('pointerout',e=>{
  const layer=e.target.closest('.mapLayer');
  if(!layer||layer.contains(e.relatedTarget))return;
  layer.dataset.hovered='';
  for(const item of layer.querySelectorAll('.mapFade'))item.classList.remove('mapFade');
});
