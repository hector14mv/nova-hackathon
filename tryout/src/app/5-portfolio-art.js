// The same compact illustrations travel with the offline portfolio.
const coverColor={mint:'#ace8d7',gold:'#ffda72',lilac:'#d4c6ff',sky:'#abd8ff',coral:'#ffb49a'};
const projectDrawings={
  research:`<g transform="translate(124 31) rotate(-6 89 47)">
    <rect x="4" y="6" width="172" height="96" rx="8" fill="#17254e"/>
    <rect width="172" height="96" rx="8" fill="#fff"/>
    <path d="M17 18h56M17 26h29" stroke="#bcc8ed" stroke-width="4"/>
    <path d="M21 78V60h20v18m13 0V44h20v34m13 0V52h20v26m13 0V29h20v49" fill="#3956da" stroke="none"/>
    <path d="M15 78h141"/></g>
    <g transform="translate(281 64)"><path d="m22 22 38 38" stroke-width="16"/><path d="m22 22 38 38" stroke="#ffce55" stroke-width="9"/>
    <circle r="35" fill="#536ff1"/><circle r="28" fill="#fff"/><path d="M-19 10-6-4 3 3 19-14" stroke="#2552d5" stroke-width="5"/><path d="M8-14h11v11" stroke="#2552d5" stroke-width="5"/></g>`,
  software:`<g transform="translate(123 26) rotate(-5 92 55)">
    <rect x="4" y="5" width="183" height="108" rx="9" fill="#17254e"/>
    <rect width="183" height="108" rx="9" fill="#304bc9"/><path d="M0 21V9q0-9 9-9h165q9 0 9 9v12Z" fill="#fff"/>
    <path d="M12 11h4m7 0h4m7 0h4" stroke-width="5"/>
    <path d="m68 47-20 16 20 16m43-32 20 16-20 16" stroke="#fff" stroke-width="8"/><path d="M98 39 82 88" stroke="#a9edd3" stroke-width="7"/></g>
    <path d="m275 68 59 30-26 6 13 27-16 7-13-27-17 20Z" fill="#ffce55"/>`,
  campaign:`<path d="m177 89 13 44 31-4-10-37" fill="#fff"/>
    <g transform="rotate(-12 224 80)"><ellipse cx="288" cy="77" rx="25" ry="17" fill="#ffd45c"/>
    <path d="M179 54q58 0 101-30v106q-44-30-101-30Z" fill="#fff"/>
    <path d="M176 54h24v46h-24q-26 0-26-23t26-23Z" fill="#3b57dc"/>
    <rect x="272" y="20" width="16" height="115" rx="7" fill="#3b57dc"/>
    <path d="M321 51l14-10m-9 36h18m-23 23 14 10" stroke-width="6"/></g>`,
  pitchSales:`<g transform="translate(209 81)"><circle cx="4" cy="6" r="59" fill="#17254e"/>
    <circle r="59" fill="#fff"/><circle r="43" fill="#3454d0"/><circle r="26" fill="#fff"/><circle r="11" fill="#3454d0"/>
    <path d="M0 0 92-47" stroke-width="7"/><path d="m64-33 10-25 34-17-10 26 26 6-35 17Z" fill="#ffd364"/></g>`,
  uxCase:`<g transform="translate(140 19) rotate(-9 64 54)">
    <rect x="4" y="5" width="135" height="115" rx="9" fill="#17254e"/><rect width="135" height="115" rx="9" fill="#fff"/>
    <rect x="14" y="15" width="107" height="53" rx="4" fill="#3859d7"/><path d="m17 63 31-32 22 22 17-11 30 21" fill="#ace8d7" stroke="none"/>
    <circle cx="98" cy="30" r="8" stroke="none" fill="#ffce55"/><path d="M16 83h83M16 95h49" stroke-width="5"/></g>
    <g transform="translate(290 76) rotate(34)"><path d="M-11-46h22v85L0 61l-11-22Z" fill="#feda61"/><rect x="-11" y="-57" width="22" height="19" rx="4" fill="#fc916a"/><path d="M-11 39h22L0 61Z" fill="#fff"/></g>`,
  folder:`<g transform="translate(129 23) rotate(-6 95 59)">
    <path d="M0 23V9Q0 0 9 0h57l19 17h87q9 0 9 9v82H0Z" fill="#2f48be"/>
    <rect x="33" y="12" width="134" height="88" rx="5" fill="#ffdd78" transform="rotate(13 100 48)"/>
    <rect x="26" y="20" width="135" height="82" rx="6" fill="#fff"/><path d="M43 32h45" stroke="#9eace0" stroke-width="5"/>
    <path d="M6 115 18 51q1-8 9-8h160q8 0 6 8l-11 56q-1 8-10 8Z" fill="#4a68e9"/>
    <path d="M102 57v41m-20-20h40" stroke="#fff" stroke-width="8"/></g>`
};
export function projectArt(kind,color){
  const sparks=`<path d="M74 44h22m-11-11v22m257 53h18m-9-9v18" stroke-width="4"/>
    <path d="M111 115h6m215-78h5" stroke-width="6"/>`;
  return `<div class="projectArt" aria-hidden="true" style="background-color:${coverColor[color]}">
    <svg viewBox="0 0 440 160" fill="none" stroke="#17254e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${sparks}${projectDrawings[kind]}</svg></div>`;
}
