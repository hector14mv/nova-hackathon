// The same miniature landscapes and portraits follow a member into chat.
const skies=[
 ['#c5caff','#ffd2b5','#a69bdd','#7166b0','#4b4888'],
 ['#82c8ff','#e1f4ff','#91bfee','#6097d6','#4166ac'],
 ['#ffb28e','#ffe6ab','#f5a078','#cf7375','#894d75'],
 ['#81dcdb','#f9f2bd','#7cc4ae','#409b97','#206276'],
 ['#b2a1ff','#ffd9d1','#b196d5','#846abc','#584390']
];
function landscape(index){
  const [sky,haze,far,mid,near]=skies[index%skies.length],sun=85+index*11%28;
  const block=(x,y,w,h,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  const cloud=(x,y)=>`<path fill="#fff" opacity=".8" transform="translate(${x} ${y})" d="M0 0h3v-1h2v-2h6v1h2v1h4v1h4v1H0Z"/>`;
  const hills=(height,fill,shift)=>`<path fill="${fill}" d="M0 32${Array.from({length:66},(_,i)=>{
    const y=Math.round(height+3*Math.sin((i+shift)/5)+2*Math.cos(i/3+index)+Math.sin(i*.68));
    return `V${y}h2`;
  }).join('')}V32Z"/>`;
  let town='';
  for(let i=0,x=0;x<132;i++){
    const w=4+(i*7+index)%6,y=17+Math.round(4*Math.sin(index+i*.86))+(i*3+index)%7;
    const shade=i%3?mid:near;
    town+=block(x,y,w,32-y,shade)+block(x+1,y-1,w-3,1,shade);
    if(i%4===0)town+=block(x+2,y-5,1,5,shade);
    for(let k=1;k<w-1;k+=2)for(let r=y+2;r<31;r+=3)if((r+k+i)%4===1)town+=block(x+k,r,1,1,'#ffecb7');
    x+=w;
  }
  return `<svg class="skyline" aria-hidden="true" viewBox="0 0 132 32" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges">
    ${block(0,0,132,32,sky)}${[.2,.35,.55,.72,1].map((a,i)=>`<g opacity="${a}">${block(0,4+i*3,132,28-i*3,haze)}</g>`).join('')}
    <circle cx="${sun}" cy="13" r="7" fill="#fff6c1"/>
    ${cloud(4+index,9)}${cloud(44+index*2,13)}${cloud(107-index,7)}
    <path d="M65 6h2v1h1v1h1V7h1V6h2M76 4h1v1h2V4h1" fill="none" stroke="${near}" stroke-width=".8"/>
    ${hills(16,far,index*4)}${index%2?town:hills(21,mid,8)}${hills(27,near,15)}
  </svg>`;
}
const portraits=[
 ['#ffe2b1','#f5b487','#632f32','#c34d46',0,''],
 ['#b7e0ff','#edb184','#292339','#3d53c5',1,'glasses'],
 ['#ffe5bf','#ad6549','#33202c','#116758',2,'hoops'],
 ['#b6e6db','#edb791','#262739','#d06d43',3,'beard'],
 ['#ded4ff','#ffd0a1','#b45c33','#7342ae',2,'glasses'],
 ['#ffd4c7','#f9be93','#472837','#a3324a',0,'hoops'],
 ['#bfebdb','#af6f50','#211c2c','#277879',1,'beard'],
 ['#ffd9a8','#d38a68','#242539','#4b52ab',2,'glasses'],
 ['#d3d5ff','#b97550','#252335','#126475',3,'glasses'],
 ['#e1ccff','#f2b497','#8f4435','#43548c',1,''],
 ['#fed1de','#ad6947','#34243a','#274e62',0,'glasses'],
 ['#fbe1b1','#f5b889','#984530','#41398c',3,'beard'],
 ['#b2e9da','#ffcca3','#7c354b','#da6346',2,'hoops'],
 ['#becdff','#d49469','#271f34','#335e59',1,'']
];
function avatarArt(i){
  const [bg,skin,hair,shirt,style,detail]=portraits[i];
  const fringe=[
    'M5 15V8h2V6h3V4h10v2h3v3h2v9h-3v-5h-3v-2h-3V9h-2v3h-3v2H9v4H6Z',
    'M5 15V9h2V5h3V3h5v2h5V4h4v3h3v5h-2v5h-2v-4h-3v-2h-5v1h-5v2H9v4H7v-3Z',
    'M5 17V8h3V6h3V5h9v1h3v2h3v10h-3v-4h-2v-2h-4v-2h-1v2h-4v1H9v5H7v-1Z',
    'M6 17V8h2V6h3V4h10v2h3v2h2v9h-3v-5h-2v-2h-9v1h-2v3H9v3Z'
  ];
  return `<svg viewBox="0 0 32 32" aria-hidden="true" shape-rendering="crispEdges">
    <path fill="${bg}" d="M0 0h32v32H0z"/>
    <path fill="${hair}" d="${style===0?'M5 12h20v7h2v9H4v-8h1Z':style===2?'M17 7V2h2V0h6v2h2v6h-3v2Z':'M6 15h20v3H6Z'}"/>
    <path fill="${shirt}" d="M2 32v-3h3v-2h5v-2h12v2h5v2h3v3Z"/>
    <path fill="#fff" opacity=".75" d="M10 25h12v2h-2v2h-8v-2h-2Z"/>
    <path fill="${skin}" d="M12 22h8v5h-8z"/><path opacity=".2" d="M12 22h8v3h-8Z"/>
    <path fill="${skin}" d="M8 9h16v7h2v4h-3v2h-2v2H11v-2H9v-2H6v-4h2Z"/>
    <path fill="${hair}" d="${fringe[style]}"/>
    <path fill="#fff" opacity=".16" d="M9 8V7h2V6h5v1h-4v1Z"/>
    <path fill="#20182a" d="M11 15h2v3h-2zm8 0h2v3h-2Z"/>
    <path fill="#d65e52" opacity=".55" d="M9 18h3v1H9zm11 0h3v1h-3Z"/>
    ${detail==='glasses'?'<path fill="none" stroke="#272136" d="M9 14h6v5H9zm8 0h6v5h-6zm-2 2h2"/>':detail==='hoops'?'<path fill="#ffda54" d="M6 19h2v3H6zm18 0h2v3h-2Z"/>':detail==='beard'?`<path fill="${hair}" d="M9 18h1v2h2v2h8v-2h2v-2h1v4h-2v2h-2v1h-6v-1h-2v-2H9Z"/>`:''}
    <path fill="#813936" d="M14 20h4v1h-4zm4-1h1v1h-1Z"/>
  </svg>`;
}
