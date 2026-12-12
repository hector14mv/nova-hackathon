import { canon } from '../engine.js';

// The selected field outranks incidental keywords. Outside the chosen
// fields require corroboration, e.g. SQL + analytics, not just "AI".
export function matchRole(c,profile){
  const ar=profile.areas.includes(c.type),long=c.hours>profile.hours;
  const tags=[...new Set(c.tags.map(canon))].filter(k=>profile.tags.includes(k));
  const relevant=ar||tags.length>=2||(!profile.areas.length&&tags.length);
  const affinity=Math.min(tags.length,4)*2+tags.length/Math.max(1,c.tags.length);
  return {c,ar,tags,long,s:relevant?(ar?12:0)+affinity-(long?1:0):0};
}
