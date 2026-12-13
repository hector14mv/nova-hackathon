import { canon } from '../engine.js';

// The selected field outranks incidental keywords. Outside the chosen
// fields require corroboration, e.g. SQL + analytics, not just "AI".
export function matchRole(c,profile){
  const ar=profile.areas.includes(c.type),long=c.hours>profile.hours;
  // The percentage is skill coverage, independent of preferences and ranking.
  const skills=new Set(profile.tags.map(canon).filter(Boolean));
  const required=[...new Set(c.tags.map(canon).filter(Boolean))];
  const tags=required.filter(k=>skills.has(k)),missing=required.filter(k=>!skills.has(k));
  const percent=required.length&&skills.size?Math.round(100*tags.length/required.length):null;
  const relevant=ar||tags.length>=2||(!profile.areas.length&&tags.length);
  const affinity=Math.min(tags.length,4)*2+tags.length/Math.max(1,required.length);
  return {c,ar,tags,missing,percent,long,s:relevant?(ar?12:0)+affinity-(long?1:0):0};
}
