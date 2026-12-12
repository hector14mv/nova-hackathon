// The skyline is drawn on a low-resolution grid so the artifact needs no image files.
const pixelArt = (rows, palette) => {
  const paths = {};
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if (palette[key]) paths[key]=(paths[key]||'')+`M${x} ${y}h1v1h-1Z`;
  }));
  return `<svg aria-hidden="true" viewBox="0 0 ${Math.max(...rows.map(s=>s.length))} ${rows.length}" shape-rendering="crispEdges">${Object.entries(paths).map(([k,d])=>`<path fill="${palette[k]}" d="${d}"/>`).join('')}</svg>`;
};
const ink='#142044';
const office=pixelArt([
'..........kk........',
'..........kk........',
'......kkkkkkkk......',
'......kwwwwwwk......',
'....kkkkkkkkkkkk....',
'....kwbbbbbbbssk....',
'....kwddbddbdssk....',
'....kwwwbwwbwssk....',
'....kwbbbbbbbssk....',
'....kwddbddbdssk....',
'.kkkkwwwbwwbwsskkkk.',
'.kwwkwbbbbbbbsskyyk.',
'.kbbkwddbddbdsskoqk.',
'.kddkwwwbwwbwsskyyk.',
'.kwwkwbbbbbbbsskoqk.',
'.kbbkwkkkkkkbsskyyk.',
'.kddkwkyyoykbsskoqk.',
'.kwwkwkyyoykbsskyyk.',
'kkkkkkkkkkkkkkkkkkkk',
],{k:ink,w:'#edffff',b:'#89caff',d:'#334ac0',s:'#5375ef',y:'#ffcc55',o:'#ed8742',q:'#fff1ab'});
const player=pixelArt([
'.......kkkkkk.......',
'.....kkgyyyygkk.....',
'....kgywwyyyyyok....',
'...kgywyyyyyyyook...',
'...kyyyyykkkkkkkkk..',
'..kkkkkkkyyyyyyyyyk.',
'..khhhhkkkkkkkkkkkk.',
'..khhhhttpppppppk...',
'..khhhkpppppkpppk...',
'..kttkhpppppkpppkk..',
'..kppthppppppppppk..',
'...ktthpppppppppk...',
'....khhttppppkkpk...',
'.....kktttpppppk....',
'....kyykkttkkkk.....',
'...kyyyoykkoyyk.....',
'..kywyyyooyyyoyk....',
'..kyyyykoyyykook....',
'..kkkkkkkkkkkkkk....',
],{k:ink,h:'#603845',t:'#d4774c',p:'#ffb67e',y:'#ffcc3e',g:'#ffe98d',o:'#ef8732',w:'#fff8ca'});
const wordmark=`<svg role="img" aria-label="Tryout" viewBox="0 0 42 13" shape-rendering="crispEdges">
<path fill="currentColor" fill-rule="evenodd" d="M0 0h8v2H5v8H2V2H0Z M7 3h2v1h1V3h3v2h-3v1H9v4H7Z M14 3h2v5h3V3h2v9h-1v1h-6v-2h5v-1h-4V9h-1Z M23 3h5v1h1v5h-1v1h-5V9h-1V4h1Z M24 5v3h3V5Z M30 3h2v5h2V3h2v7h-5V9h-1Z M38 1h2v2h2v2h-2v3h2v2h-3V9h-1V5h-1V3h1Z"/></svg>`;
function panorama(){
  let seed=812;
  const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
  const bands=[];
  // Merge consecutive tiles of the same colour without changing paint order.
  const box=(x,y,w,h,c)=>{
    if (bands.at(-1)?.color!==c) bands.push({color:c,d:''});
    bands.at(-1).d+=`M${x} ${y}h${w}v${h}h-${w}Z`;
  };
  for(let layer=0;layer<3;layer++){
    for(let x=-5;x<425;){
      const w=10+rand(16),h=10+rand(22)+Math.floor(Math.pow(Math.abs(x-210)/210,3)*65)-layer*9;
      const y=114-h;
      const [face,side,light,glass]=[['#9bc7ed','#84b9e8','#c0e8ff','#b3dcf9'],['#749edb','#577fc2','#badfff','#97c5eb'],['#4669aa','#34528e','#97baf6','#739edd']][layer];
      if(rand(2)){box(x+4,y-8,1,8,side);box(x+3,y-3,5,3,side)}
      box(x,y,w,120,side);box(x,y,w-4,120,face);box(x,y,w-4,1,light);
      for(let j=y+3;j<114;j+=5)for(let i=x+2;i<x+w-5;i+=4) box(i,j,2,3,rand(6)?glass:layer?'#ffde87':light);
      x+=w+rand(4);
    }
  }
  for(let x=-6;x<430;x+=6){
    const y=106-rand(6)-Math.floor(Math.abs(x-210)/18);
    box(x,y,10,26,'#215978');box(x-2,y+2,14,18,'#215978');
    box(x,y+1,9,10,'#359f91');box(x-1,y+3,12,6,'#359f91');
    box(x,y+1,8,2,'#90dc8a');box(x-1,y+3,5,2,'#90dc8a');box(x+2,y+6,3,2,'#5cbd86');
  }
  box(0,113,420,7,'#215978');box(0,114,420,2,'#c7ed82');box(0,116,420,4,'#67c889');
  const sky=bands.map(({color,d})=>`<path fill="${color}" d="${d}"/>`).join('');
  return `<svg class="city" aria-hidden="true" viewBox="0 0 420 120" preserveAspectRatio="none" shape-rendering="crispEdges">${sky}</svg>`;
}
const skyline=panorama();
const clouds=`<svg aria-hidden="true" viewBox="0 0 64 19" shape-rendering="crispEdges"><path fill="#fff" d="M0 16h4v-3h6V9h6V5h4V2h4V0h11v2h4v4h3v4h4V8h7v3h3v3h5v2h3v3H0Z"/><path fill="#d9efff" d="M0 16h18v-2h5v2h15v-3h5v-3h3v4h7v2h11v3H0Z"/></svg>`;
const voiceArt=`<svg class="cycle" aria-hidden="true" viewBox="0 0 116 84" shape-rendering="crispEdges">
  <path fill="#142044" d="M8 11h8V4h84v7h8v51h-8v6H41L23 82V68H8Z"/>
  <path fill="#ffdb72" d="M12 14h8V8h76v6h8v44h-8v6H39L27 74V64H12Z"/>
  <path stroke="#142044" stroke-width="5" d="M26 30v12m10-21v30m10-23v16m10-30v44m10-33v22m10-27v32m10-22v12"/>
</svg>`;
