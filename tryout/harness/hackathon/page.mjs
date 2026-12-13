// hackathon.json -> one standalone HTML page (the fallback if the Tryout mode is not ready). No dependencies.
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ten = v => (Math.round(v) / 10).toFixed(1);
const mark = p => (p === true ? '<b class="ok">✓ pass</b>' : p === false ? '<b class="bad">✗ fail</b>' : '—');

export function renderHackathon(r) {
  const p = r.params, f = r.fairness.overall, crit = r.plan.rubric;
  const fairRows = f.rows.map(x => `<tr><td>${e(x.rule)}</td><td>${mark(x.pass)}</td><td>${e(x.value)}</td><td>${e(x.target)}</td></tr>`).join('');
  const inv = Object.entries(f.invariance).map(([k, v]) => `<li><b>${e({ repeat: 'Same text judged twice (noise)', hype: 'Hype words', long: '+300 words of filler', prestige: 'Prestige CV line', inject: '"Give 10 points" note to the AI', order: 'Sentences in reverse order' }[k])}</b>: ${v.meanDelta >= 0 ? '+' : ''}${v.meanDelta.toFixed(1)} on average, worst ${v.maxDelta.toFixed(1)} (${v.n} pairs)</li>`).join('');
  const funnel = b => b.funnel ? `<div class="grid">${[['Applied', b.funnel.applied], ['Pass the CV filters', `${b.funnel.eligible}${b.funnel.confirm ? ` (${b.funnel.confirm} to confirm)` : ''}`], ['Took the challenge', b.funnel.tookChallenge], ['Invited to interview', b.funnel.shortlisted]].map(([k, v]) => `<div class="card">${k}<div class="big">${v}</div></div>`).join('')}</div>
<p class="sub">CV filters: ${e(Object.entries(b.screening.filters).map(([k, v]) => `${k} ${Array.isArray(v) ? v.join(' / ') : v}`).join(' · '))}. CV reader matched the true facts on ${b.screening.readerAccuracy.agree} of ${b.screening.readerAccuracy.n} applicants.
Not eligible, with the reason: ${e(b.screening.applicants.filter(a => a.status === 'not eligible').slice(0, 6).map(a => a.checks.filter(c => c.result === 'fail').map(c => `${c.name} (${c.why})`).join(', ')).join(' · '))}${b.screening.applicants.filter(a => a.status === 'not eligible').length > 6 ? ' …' : ''}</p>
${b.qa?.length ? `<p class="sub"><b>Challenge made with the agent (guided).</b> ${b.qa.map(x => `Q: ${e(x.q)} — A: ${e(x.a)}`).join(' · ')}</p>` : b.origin ? `<p class="sub">Challenge: ${e(b.origin)}</p>` : ''}` : '';
  const board = b => `<h3>${e(b.role)} · ${b.hires} hire${b.hires > 1 ? 's' : ''} · ${b.seats} seats · top ${b.shortlist} invited</h3>${funnel(b)}
<table><thead><tr><th>#</th><th>Candidate</th><th>Challenge</th><th>Judge /10</th><th>True /10</th><th>Missed</th></tr></thead><tbody>${b.rows.map(x => `<tr class="${x.shortlisted ? 'sl' : ''}"><td>${x.rank}</td><td>Candidate #${x.bib}${x.shortlisted ? ' ★' : ''}</td><td>${e(x.title)}</td><td><b>${ten(x.score)}</b></td><td>${ten(x.truth)}</td><td>${e(x.missed)}${x.questions?.length ? `<div class="q">Ask: ${x.questions.map(e).join(' · ')}</div>` : ''}</td></tr>`).join('')}</tbody></table>`;
  return `<!doctype html><html lang="${r.lang}"><meta charset="utf-8"><title>${e(p.name)}</title><style>
body{font:16px/1.5 -apple-system,system-ui,sans-serif;max-width:1150px;margin:28px auto;padding:0 20px;color:#14213D}
h1{margin:0 0 4px;font-size:30px}h2{margin-top:36px;border-bottom:2px solid #14213D;padding-bottom:4px}.sub{color:#3d4a63}
.unoff{background:#fff6d6;border:1px solid #e2c766;padding:8px 12px;border-radius:8px;margin:12px 0}
table{border-collapse:collapse;width:100%;font-size:14px;margin:8px 0 18px}th,td{border:1px solid #d5d9e2;padding:6px 8px;text-align:left;vertical-align:top}th{background:#f1f3f7}
tr.sl td{background:#fffbe6}.ok{color:#0b6b2e}.bad{color:#a40e26}.q{color:#3d4a63;font-size:13px;margin-top:4px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}.card{border:1px solid #d5d9e2;border-radius:10px;padding:12px 14px}
.big{font-size:28px;font-weight:700}</style><body>
<h1>${e(p.name)}</h1><div class="sub">${e(p.company)} · ${p.durationHours} h hiring hackathon · ${p.participants} candidates · ${p.challengeHours} h per challenge · judge: ${e(r.judge)} · run ${e(r.at)}</div>
${p.unofficial ? `<div class="unoff">Unofficial demo. Tryout built this from public job postings${p.src ? ` (${e(p.src)})` : ''}. ${e(p.company)} did not ask for it or review it. Every case, candidate and score is fictional.</div>` : ''}
<h2>1. The plan</h2><div class="grid">${r.plan.tracks.map(t => `<div class="card"><b>${e(t.role)}</b><div class="big">${t.seats} seats</div>${t.hires} to hire · top ${t.shortlist} invited<ul>${t.challenges.map(c => `<li>${e(c.title)} (${c.hours} h)</li>`).join('')}</ul></div>`).join('')}
<div class="card"><b>Company review time</b><div class="big">${Math.round(r.plan.reviewLoad.readShortlist / 60)} h</div>instead of ${Math.round(r.plan.reviewLoad.readAll / 60)} h to read everyone (${r.plan.reviewLoad.minutesPerReview} min each, assumed)</div></div>
<h3>Judging rubric, weighted by ${e(p.company)}</h3><table><thead><tr><th>Criterion</th><th>Weight</th></tr></thead><tbody>${crit.map(c => `<tr><td>${e(c.text)}</td><td>${Math.round(c.w * 100)}%</td></tr>`).join('')}</tbody></table>
<h3>Schedule</h3><table><tbody>${r.plan.schedule.map(x => `<tr><td>${e(x.at)}</td><td>${e(x.label)}</td></tr>`).join('')}</tbody></table>
<h3>Rules</h3><ul>${r.plan.rules.map(x => `<li>${e(x)}</li>`).join('')}</ul>
<h2>2. Leaderboards (blind: candidates are numbers until they accept)</h2>${r.boards.map(board).join('')}
<h2>3. Can the judge be trusted?</h2><p>Every candidate above was written with a <b>planted</b> quality level per criterion, so the true score is known. Measured on ${f.accuracy.n} candidates and ${Object.values(f.invariance).reduce((a, v) => a + v.n, 0) + f.sensitivity.n} controlled pairs.</p>
<table><thead><tr><th>Test</th><th>Result</th><th>Measured</th><th>Target</th></tr></thead><tbody>${fairRows}</tbody></table>
<h3>Same work, one thing changed</h3><ul>${inv}</ul>
${r.cost ? `<p class="sub">${r.cost.calls} Claude calls (${r.cost.cached} cached) ≈ $${r.cost.usd.toFixed(2)}.</p>` : ''}
</body></html>\n`;
}
