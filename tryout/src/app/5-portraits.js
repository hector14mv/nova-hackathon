// Fixed 4x4 atlas of fictional portraits, inset to exclude adjacent tiles.
function samplePortrait(index){
  const pos=i=>(i+0.01)/3.02*100;
  return `<span class="portrait samplePhoto" aria-hidden="true" style="background-position:${pos(index%4)}% ${pos(Math.floor(index/4))}%"></span>`;
}
