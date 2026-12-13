// result.json -> one HTML page: the open challenge, the company's checklist, the shortlist, the evidence per item.
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BAND = { in: ['Invite', 'in'], close: ['Too close: read it yourself', 'close'], out: ['Not this time', 'out'] };
const MARK = { met: '✓ met', missed: '✗ missed', uncertain: '? uncertain' };

export function renderCheck(r) {
  const c = r.challenge, items = r.checklist.items, rng = s => (s.low === s.high ? `${s.point}` : `${s.low}–${s.high}`);
  const params = Object.entries(c.params || {}).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' / ') : v}`).join(' · ');
  const row = x => `<tr class="${BAND[x.band][1]}"><td>${x.rank}</td><td>Candidate ${e(x.id)}</td><td><b>${rng(x.score)}</b>/100</td><td>${x.score.met}/${items.length}${x.score.uncertain ? ` · ${x.score.uncertain}?` : ''}</td><td>${BAND[x.band][0]}${x.score.mustMissing.length ? ` (missing must-have ${x.score.mustMissing.join(', ')})` : ''}</td></tr>`;
  const detail = x => `<details><summary>Candidate ${e(x.id)} · ${rng(x.score)}/100 · ${BAND[x.band][0]} · ${e(x.file)}${x.via === 'pdftotext' || x.via === 'claude' ? ' (PDF)' : ''}</summary>
<table><thead><tr><th>Item</th><th>Result</th><th>Evidence from the answer</th></tr></thead><tbody>${items.map((it, i) => { const v = x.results[i]; return `<tr class="${v.status}"><td>${it.id}${it.must ? ' ★' : ''} ${e(it.text)}</td><td>${MARK[v.status]}${it.kind === 'open' ? ` <span class="sub">(${v.yes ?? 0}/${v.votes} votes)</span>` : ''}</td><td>${v.quote ? `“${e(v.quote)}”` : ''}<div class="sub">${e(v.why)}</div></td></tr>`; }).join('')}</tbody></table></details>`;
  return `<!doctype html><html lang="${c.lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(c.title)}</title><style>
:root{--ink:#14213D;--line:#d5d9e2;--soft:#f1f3f7;--in:#e7f6ec;--close:#fff6d6;--out:#fff}
body{font:16px/1.5 -apple-system,system-ui,sans-serif;max-width:1100px;margin:28px auto;padding:0 16px;color:var(--ink);background:#fff}
h1{margin:0 0 6px;font-size:28px}h2{margin-top:34px;border-bottom:2px solid var(--ink);padding-bottom:4px}.sub{color:#4a5670;font-size:14px}
.box{border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:10px 0}.lock{background:var(--soft)}
table{border-collapse:collapse;width:100%;font-size:14px;margin:8px 0}th,td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}th{background:var(--soft)}
tr.in td{background:var(--in)}tr.close td{background:var(--close)}tr.missed td:nth-child(2){color:#a40e26}tr.met td:nth-child(2){color:#0b6b2e}tr.uncertain td:nth-child(2){color:#8a5a00}
details{border:1px solid var(--line);border-radius:8px;padding:8px 12px;margin:8px 0}summary{cursor:pointer;font-weight:600}.unoff{background:#fff6d6;border:1px solid #e2c766;padding:8px 12px;border-radius:8px}</style><body>
<p class="sub">${e(c.company)} · open challenge · ${c.hours} h · answer as ${e(c.format)}</p><h1>${e(c.title)}</h1>
${c.unofficial ? `<p class="unoff">Unofficial demo built from a public job posting. ${e(c.company)} did not ask for it or review it. Every candidate here is fictional.</p>` : ''}
<h2>1. What candidates see</h2><div class="box"><p>${e(c.paragraph)}</p><p class="sub">Who can take it: ${e(params || 'anyone')}</p></div>
<div class="box lock"><b>Opens when a candidate starts</b>${c.openFiles.map(f => `<p><b>${e(f.name)}</b></p><pre style="white-space:pre-wrap">${e(f.text)}</pre>`).join('') || '<p class="sub">No files.</p>'}</div>
<h2>2. What the company checks (from its own solution)</h2><p class="sub">${r.checklist.approved ? 'Approved by the company.' : 'Draft written by the agent from the company\'s solution: the company reads, edits and approves it before answers are checked.'} ★ = must-have. Closed items are checked by code against the company's value; open items need an exact quote from the answer, ${c.votes} independent votes.</p>
<table><thead><tr><th></th><th>Item</th><th>Kind</th><th>Weight</th></tr></thead><tbody>${items.map(it => `<tr><td>${it.id}${it.must ? ' ★' : ''}</td><td>${e(it.text)}</td><td>${it.kind === 'closed' ? `value ${it.value}${it.unit ? ' ' + e(it.unit) : ''} (± ${it.tol ?? 'auto'})` : 'statement'}</td><td>${it.weight}</td></tr>`).join('')}</tbody></table>
<h2>3. Shortlist of ${c.shortlist}</h2><p class="sub">Score = share of the company's checklist met, weighted. A range means some items were uncertain (the votes split). "Too close" = the range crosses the cut, so a person decides.</p>
<table><thead><tr><th>#</th><th>Candidate</th><th>Score</th><th>Items met</th><th>Decision</th></tr></thead><tbody>${r.ranked.map(row).join('')}</tbody></table>
<h2>4. Evidence, item by item</h2>${r.ranked.map(detail).join('')}
<p class="sub">Judge: ${e(r.judge)} · ${r.cost.calls} Claude calls (${r.cost.cached} cached) ≈ $${r.cost.usd.toFixed(2)} · run ${e(r.at)}</p></body></html>\n`;
}
