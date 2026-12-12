// Sample conversations stay in this browser. Live conversations are only
// returned for a pair of published cards after a mutual connection.
let demoNetwork,liveLinks=[],liveRelations={},syncing=Promise.resolve(),polling=false;
const drafts=new Map();
function socialState(){
  if(!demoNetwork){
    const cached=load('tryout-social',{});
    const thread=(keys,minutes)=>({status:'connected',messages:keys.map((key,i)=>({
      key,id:key,mine:i%2===1,at:Date.now()-(minutes+keys.length-i)*60000
    }))});
    demoNetwork=cached.owner===me.id?cached:{owner:me.id,seen:{},peers:{
      demo4:{status:'received',messages:[]},demo8:{status:'received',messages:[]}
    }};
    if(!demoNetwork.initialized){
      const peers=demoNetwork.peers;
      if(!peers.demo7||peers.demo7.messages?.[0]?.id==='welcome'&&peers.demo7.messages.length===1)
        peers.demo7=thread(['peerIntro','peerProject','peerFeedback','peerDemo','peerMeeting'],1);
      peers.demo6??=thread(['peerSales','peerSalesReply'],18);
      peers.demo9??=thread(['peerHiDesign','peerDesignReply','peerCoffee'],45);
      demoNetwork.seen.demo6='peerSales';demoNetwork.seen.demo9='peerCoffee';
      demoNetwork.initialized=true;
    }
    saveSocial();
  }
  return demoNetwork;
}
const saveSocial=()=>saveL('tryout-social',demoNetwork);
const relation=id=>socialState().peers[id]||liveRelations[id];
const peerEdges=()=>Object.entries({...socialState().peers,...liveRelations});
const lastIncoming=edge=>edge.messages.findLast(m=>!m.mine)?.id;
const unreadPeer=(id,e)=>lastIncoming(e)&&lastIncoming(e)!==socialState().seen[id];
const unreadPeers=()=>peerEdges().filter(([id,e])=>unreadPeer(id,e)).length;
const peopleBadge=()=>me.registered?peerEdges().filter(([id,e])=>e.status==='received'||unreadPeer(id,e)).length:0;
function markPeerRead(){
  const e=relation(U.peer);
  if(e&&unreadPeer(U.peer,e)){socialState().seen[U.peer]=lastIncoming(e);saveSocial()}
}
function syncCards(action,profile,peer,message){
  if(!me.contactToken){me.contactToken=crypto.randomUUID();keepMe()}
  // Serialize mutations and background refreshes so old responses cannot
  // restore an earlier connection or overwrite a just-sent message.
  syncing=syncing.then(async()=>{
    if(action==='publish'){me.networkPending=true;keepMe()}
    try{
      const response=await fetch('/api/network',{method:'POST',headers:{'content-type':'application/json'},
        signal:AbortSignal.timeout(8000),body:JSON.stringify({action,token:me.contactToken,profile:profile&&{...publicCard(profile),mapVisible:profile.mapVisible===true},peer,message})});
      if(!response.ok)throw Error('Network');
      const data=await response.json();
      onlineCards=arr(data.cards).filter(x=>/^[a-f0-9]{64}$/.test(x.id)).map(x=>({...publicCard(x),id:x.id}));
      liveRelations=data.relations||{};
      liveLinks=arr(data.links);
      for(const id of drafts.keys())if(relation(id)?.status!=='connected')drafts.delete(id);
      if(U.peer&&relation(U.peer)?.status!=='connected')U.peer=null;
      if(data.until!==undefined&&(me.sharedUntil!==data.until||me.networkPending)){
        me.sharedUntil=data.until;me.networkPending=false;keepMe();
      }
      networkError=false;return true;
    }catch{networkError=true;return false}
  });
  return syncing;
}
function sampleAction(action,id,message){
  const peers=socialState().peers,e=peers[id];
  if(action==='request')peers[id]={status:'sent',messages:[]};
  if(action==='accept'||action==='simulate')e.status='connected';
  if(['decline','cancel','disconnect'].includes(action))delete peers[id];
  if(action==='send'){
    const at=Date.now(),count=e.messages.filter(m=>m.mine&&!m.key).length;
    e.messages.push({text:message,mine:true,at,id:crypto.randomUUID()});
    const key=['peopleThanks','peopleCoffee'][count];
    if(key)e.messages.push({key,at,id:crypto.randomUUID()});
    e.messages=e.messages.slice(-100);
  }
  saveSocial();
}
function showPeople(peopleTab,peer=null,highlight=null){
  if(peopleTab==='chats'&&!peer&&P.me.clientWidth>740){
    peer=peerEdges().filter(([,e])=>e.status==='connected').sort((a,b)=>(b[1].messages.at(-1)?.at||0)-(a[1].messages.at(-1)?.at||0))[0]?.[0];
  }
  Object.assign(U,{peopleTab,peer,peopleAlert:'',confirmPeer:null,peerMenu:false,peerQuery:'',memberId:null,memberQuery:'',highlight});
  if(peer)markPeerRead();
  draw();up('me');
}
async function changePeer(action,id){
  const sample=community.some(c=>c.id===id);
  if(U.sendingPeer||!id||(!sample&&action==='simulate'))return;
  const message=drafts.get(id)?.trim();
  if(action==='send'&&(!message||message.length>1500))return;
  U.peopleAlert='';
  if(sample)sampleAction(action,id,message);
  else{
    if(!(me.sharedUntil>Date.now())){U.peopleAlert='peopleShow';draw();up('me');return}
    U.sendingPeer=id;
    const ok=await syncCards(action,null,id,message);
    U.sendingPeer=null;
    if(!ok){U.peopleAlert='peopleUpdated';draw();return}
  }
  if(action==='disconnect'||(action==='send'&&drafts.get(id)?.trim()===message))drafts.delete(id);
  if(U.peopleTab==='map'&&action!=='send'){draw();return}
  if(action==='request'){
    showPeople('requests',null,id);
    document.getElementById('cancelPeer'+id)?.closest('.directoryRow')?.scrollIntoView({block:'nearest'});
    return;
  }
  if(['accept','simulate'].includes(action))return showPeople('connected',null,id);
  if(action==='disconnect')return showPeople('connected');
  if(['decline','cancel'].includes(action)){U.memberId=null;U.highlight=null}
  if(U.peer===id)markPeerRead();
  draw();
  if(action==='send'&&U.peer===id)$('#peer-input')?.focus({preventScroll:true});
}
const socialActions={
  ...mapActions,
  peopleTab:tab=>showPeople(tab),
  selectMember(id){
    U.memberScroll=P.me.scrollTop;U.memberId=id;draw();
    if(P.me.clientWidth<=800){up('me');$('#member-name',P.me)?.focus({preventScroll:true})}
  },
  backMembers(){
    const id=U.memberId;U.memberId=null;draw();
    P.me.scrollTop=U.memberScroll||0;
    document.getElementById('selectMember'+id)?.focus({preventScroll:true});
  },
  clearMembers(){U.memberQuery='';U.memberId=null;draw();$('#member-query',P.me)?.focus()},

  backPeers(){U.peer=null;U.peerMenu=false;draw();up('me')},
  peerOptions(){U.peerMenu=!U.peerMenu;U.confirmPeer=null;draw()},
  requestPeer:id=>changePeer('request',id),cancelPeer:id=>changePeer('cancel',id),
  acceptPeer:id=>changePeer('accept',id),declinePeer:id=>changePeer('decline',id),
  simulatePeer:id=>changePeer('simulate',id),openPeer:id=>showPeople('chats',id),
  sendPeer:id=>changePeer('send',id),
  disconnectPeer(id){if(U.confirmPeer===id)return changePeer('disconnect',id);U.confirmPeer=id;draw()},
  async refreshPeople(){
    if(polling)return;
    polling=true;
    await syncCards('list');
    polling=false;
    if(U.v==='net'&&!U.join&&!document.hidden&&U.peopleTab==='chats')markPeerRead();
    if(!networkError&&U.peopleAlert==='peopleUpdated')U.peopleAlert='';
    draw();
  }
};
const peerText=m=>m.key?t(m.key):m.text;
const peerTime=m=>new Date(m.at).toLocaleTimeString(lang==='es'?'es-ES':'en-GB',{hour:'2-digit',minute:'2-digit'});
function peerChats(friends){
  if(!friends.length)return `<div class="socialEmpty">${t('peopleNoChats')} ${btn('peopleTab','peopleDiscover','line','discover')}</div>`;
  const log=id=>relation(id).messages;
  const recent=id=>log(id).at(-1)?.at||0;
  friends.sort((a,b)=>recent(b.id)-recent(a.id));
  const card=friends.find(c=>c.id===U.peer);
  const list=friends.filter(c=>c.name.toLowerCase().includes((U.peerQuery||'').trim().toLowerCase())).map(c=>{
    const last=log(c.id).at(-1),unread=unreadPeer(c.id,relation(c.id));
    return `<button data-a="openPeer" data-v="${c.id}" ${press(c===card)}>${peerPortrait(c)}
      <span><b>${esc(c.name)}</b><small>${last?esc(peerText(last)):t('peopleNew')}</small></span>
      <span>${last?`<time>${peerTime(last)}</time>`:''}${unread?`<span class="peerDot" role="img" aria-label="${t('peopleUnread')}"></span>`:''}</span></button>`;
  }).join('');
  const chat=card?`<section class="peerRoom">
    <div class="peerHeader">${peopleButton('backPeers','peopleClose','back','compactIcon peerBack')}${peerPortrait(card)}
      <div><h2>${esc(card.name)}</h2><p>${esc(card.headline)}</p></div>
      ${peopleButton('peerOptions','peerOptions','more','compactIcon')}</div>
    ${U.peerMenu?`<div class="peerOptions"><p>${t(card.sample?'peopleChatDemo':'peopleChatLive')}</p>
      <div class="profileLinks">${socialIcons(card)}</div><div class="row">${btn('disconnectPeer',U.confirmPeer===card.id?'peopleConfirm':'peopleDisconnect','line',card.id)}${btn('peerOptions','peerCancel','line','cancel')}</div></div>`:''}
    <div id="peer-log" role="log" aria-label="${esc(card.name)}">${log(card.id).map((m,i,items)=>{
      const date=new Date(m.at),sameDay=i&&date.toDateString()===new Date(items[i-1].at).toDateString();
      const day=date.toDateString()===new Date().toDateString()?t('peerToday'):date.toLocaleDateString(lang==='es'?'es-ES':'en-GB',{day:'numeric',month:'short'});
      return `${sameDay?'':`<div class="dayBreak">${day}</div>`}<div class="peerMessage ${m.mine?'outgoing':''}">
        ${m.mine?'':peerPortrait(card)}<div class="peerBubble">${esc(peerText(m))}<time>${peerTime(m)}${m.mine?icon('check'):''}</time></div></div>`;
    }).join('')||`<div class="firstPeer">${peerPortrait(card)}<b>${esc(card.name)}</b>${t('peopleFirst')}</div>`}</div>
    <div class="peerComposer"><div><textarea rows="1" maxlength="1500" id="peer-input" placeholder="${t('peopleMessage')}" aria-label="${t('peopleMessage')}">${esc(drafts.get(card.id)||'')}</textarea>
      <button class="go compactIcon" data-a="sendPeer" data-v="${card.id}" id="sendPeer${card.id}" aria-label="${t('peopleSend')}" title="${t('peopleSend')}" ${!drafts.get(card.id)?.trim()||U.sendingPeer?'disabled':''}>${icon('send')}</button></div>
      <small>${t(card.sample?'peerSample':'peerPrivacy')}</small></div>
    </section>`:`<p class="socialEmpty peerPrompt">${t('peopleNoChats')}</p>`;
  return `<div class="peerSplit ${card?'inChat':''}"><aside class="peerList"><h2>${t('peerConversation')}</h2>
    <label>${icon('find')}<input id="peer-query" type="text" aria-label="${t('peerSearch')}" placeholder="${t('peerSearch')}" value="${esc(U.peerQuery)}"></label>
    ${list||`<p class="socialEmpty">${t('peerResults')}</p>`}</aside>${chat}</div>`;
}
setInterval(()=>{
  if(!document.hidden&&!window.claude&&me.registered&&!U.join&&U.v==='net'&&['me','both'].includes(route)&&me.sharedUntil)
    socialActions.refreshPeople();
},5000);
