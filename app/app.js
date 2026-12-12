/* Real Connections — one page, four ideas on the same network model.
   Data: data.json (built by build_data.py from the Nova kit). AI: /api/write (Claude Haiku), template fallback. */
"use strict";
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
/* ---------------- language: EN (default) / ES ----------------
   The kit is in Spanish. Logic always runs on the Spanish values; only what is shown is translated.
   tr() looks a kit string up in i18n_en.json (built by translate_data.py) and falls back to the original. */
let LANG = (() => { try { return localStorage.getItem("rc-lang") || "en"; } catch { return "en"; } })();
let EN = {}, EN_LC = {};
const EN_PATTERNS = [
  [/^(.+) · ([\d.]+) años juntos$/, (m) => `${m[1]} · ${m[2]} years together`],
  [/^Encargos en (.+)$/, (m) => `Commissions in ${m[1]}`],
  [/^(.+) en (.+)$/, (m) => (EN[m[1]] ? `${EN[m[1]]} in ${trCity(m[2])}` : null)],
];
const trCity = (c) => EN[c] || c;
function tr(s) {
  if (LANG !== "en" || typeof s !== "string" || !s) return s;
  if (EN[s] !== undefined) return EN[s];
  const lc = EN_LC[s];
  if (lc !== undefined) return lc;
  for (const [re, f] of EN_PATTERNS) { const m = s.match(re); if (m) { const r = f(m); if (r) return r; } }
  return s;
}
function setLang(l) {
  try { localStorage.setItem("rc-lang", l); } catch {}
  if (P && P[ME]) location.hash = P[ME].id;
  location.reload();
}
const escRaw = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const esc = (s) => String(tr(s) ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pct = (x) => Math.round(x * 100) + "%";
const first = (p) => p.name.split(" ")[0];
const initials = (n) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const short = (s, n = 90) => (s = tr(s), s && s.length > n ? s.slice(0, n - 1).trim() + "…" : s || "");
const SVGNS = "http://www.w3.org/2000/svg";

let CIRCLES = {};
let D, P, ADJ, EMP, ME = 0, USE_INF = true, LAST_PATH = null, LAST_Q = null;
const cache = new Map();
const decisions = new Map(); // me -> Map(j -> 'pass' | 'match' | 'pending')

const coName = (id) => (D.companies[id] ? D.companies[id].n : id);
const SENIOR = new Set(["Senior", "Mánager", "Director/a", "C-level"]);
const hires = (p) => p.hiring.startsWith("Sí");
const givesWork = (p) => p.help.includes("Dar trabajo o encargos");

/* ---------------- data + graph ---------------- */
Promise.all([
  fetch("data.json").then((r) => r.json()),
  fetch("i18n_en.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
]).then(([data, en]) => {
  EN = en;
  for (const [k, v] of Object.entries(EN)) EN_LC[k.toLowerCase()] = v.toLowerCase();
  init(data);
});

// Data only, no DOM: also used by tests/app_logic.test.mjs.
function loadGraph(data) {
  D = data; P = D.people; cache.clear();
  ADJ = P.map(() => []);
  for (const [a, b, s, k, lab, ctx, last, trust, why] of D.edges) {
    const base = { s, k, lab, ctx, last, trust, why };
    ADJ[a].push({ ...base, j: b }); ADJ[b].push({ ...base, j: a });
  }
  EMP = {};
  P.forEach((p, i) => p.cur.forEach((c) => (EMP[c] = EMP[c] || []).push(i)));
  CIRCLES = {};
  P.forEach((p, i) => (p.ev || []).forEach((c) => (CIRCLES[c] = CIRCLES[c] || []).push(i)));
}
// Event circles: people who met contacts at the same sector events in the same city ("Tecnología en Barcelona").
const sharedEv = (a, b) => (P[a].ev || []).filter((c) => (P[b].ev || []).includes(c));
const knows = (a, b) => ADJ[a].some((e) => e.j === b && e.k !== "i");
function init(data) {
  loadGraph(data);

  $("#people-list").innerHTML = P.map((p) => `<option value="${escRaw(p.name)} · ${esc(p.role)} · ${esc(p.city)} (${p.id})">`).join("");
  const [hId, hCo] = location.hash.slice(1).split(":");
  const fromHash = P.findIndex((p) => p.id === hId), demo = P.findIndex((p) => p.id === "R054");
  setupGraphControls();
  setupEventCities();
  setMe(fromHash >= 0 ? fromHash : demo >= 0 ? demo : pickDemoPerson());
  if (fromHash >= 0 && hCo) setTimeout(() => { $("#target-co").value = hCo; findPathToCompany(hCo); }, 50);
  $$("[data-demo]").forEach((b) => (b.onclick = () => {
    const i = P.findIndex((p) => p.id === b.dataset.demo);
    if (i < 0) return;
    showTab("reach"); setMe(i);
    const c = autoTarget(i);
    if (c) setTimeout(() => { $("#target-co").value = c; findPathToCompany(c); }, 650);
  }));



  $("#who").addEventListener("change", (e) => {
    const m = e.target.value.match(/\((R\d+)\)/);
    if (m) setMe(P.findIndex((p) => p.id === m[1]));
  });
  $("#who-random").onclick = () => {
    const pool = P.map((p, i) => i).filter((i) => P[i].sat <= 2 && ADJ[i].length >= 2 && i !== ME);
    setMe(pool[Math.floor(Math.random() * pool.length)]);
  };
  $$(".tabs button").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  $("#use-inferred").onchange = (e) => {
    USE_INF = e.target.checked; LAST_PATH = null; renderReach();
    if (LAST_Q) LAST_Q.co ? findPathToCompany(LAST_Q.co) : findPathToPerson(LAST_Q.p);
  };

  $("#find-path").onclick = () => findPathToCompany($("#target-co").value);
  $("#pass").onclick = () => decide("pass");
  $("#connect").onclick = () => decide("connect");
  $("#ev-go").onclick = generateEvent;
  $("#loc-who").onchange = (e) => renderLocal(+e.target.value);
  $("#modal-x").onclick = () => ($("#modal").hidden = true);
  $("#modal").onclick = (e) => { if (e.target.id === "modal") $("#modal").hidden = true; };
  $("#modal-copy").onclick = () => { navigator.clipboard.writeText($("#modal-text").value); $("#modal-copy").textContent = "Copied ✓"; setTimeout(() => ($("#modal-copy").textContent = "Copy"), 1200); };
  $("#gf-typical").onclick = () => { GF_MODE = "typical"; renderGive(); };
  $("#gf-give").onclick = () => { GF_MODE = "give"; renderGive(); };
  $("#gf-ai").onclick = writeGive;
  for (const b of $$(".lang button")) { b.classList.toggle("on", b.dataset.lang === LANG); b.setAttribute("aria-pressed", b.dataset.lang === LANG); b.onclick = () => b.dataset.lang !== LANG && setLang(b.dataset.lang); }
  if (LANG === "es") startUiEs();
  renderWhy();
  showTab("reach");
}

function showTab(t) {
  document.body.dataset.tab = t;
  $$(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
  $$(".tab").forEach((s) => s.classList.toggle("on", s.id === "tab-" + t));
  $("#me").hidden = t === "reach" || t === "twins"; // these tabs have their own "you" card
}

/* Best (most trusted) path from src: Dijkstra on -log(strength); chain quality = product of strengths. */
function bestFrom(src, inf = USE_INF, maxH = 4) {
  const key = src + "|" + inf;
  if (cache.has(key)) return cache.get(key);
  const n = P.length, cost = new Float64Array(n).fill(Infinity), hops = new Int8Array(n), prev = new Int16Array(n).fill(-1),
    prevE = new Array(n), done = new Uint8Array(n);
  cost[src] = 0;
  for (;;) {
    let u = -1, b = Infinity;
    for (let k = 0; k < n; k++) if (!done[k] && cost[k] < b) { b = cost[k]; u = k; }
    if (u < 0) break;
    done[u] = 1;
    if (hops[u] >= maxH) continue;
    for (const e of ADJ[u]) {
      if (e.k === "i" && !inf) continue;
      const c = b - Math.log(e.s);
      if (c < cost[e.j]) { cost[e.j] = c; prev[e.j] = u; prevE[e.j] = e; hops[e.j] = hops[u] + 1; }
    }
  }
  const R = { cost, prev, prevE, hops, q: (k) => Math.exp(-cost[k]) };
  cache.set(key, R);
  return R;
}
function pathTo(R, t) {
  if (!isFinite(R.cost[t])) return null;
  const nodes = [t], edges = [];
  let x = t;
  while (R.prev[x] >= 0) { edges.unshift(R.prevE[x]); x = R.prev[x]; nodes.unshift(x); }
  return { nodes, edges, q: R.q(t) };
}
function bestToCompany(src, co, inf = USE_INF) {
  const R = bestFrom(src, inf);
  let best = null;
  for (const t of EMP[co] || []) {
    if (t === src) continue;
    const p = pathTo(R, t);
    if (p && (!best || p.q > best.q)) best = p;
  }
  return best;
}
function reachStats(src, inf) {
  const R = bestFrom(src, inf), cos = new Set(), people = [];
  P.forEach((p, k) => {
    if (k !== src && R.q(k) > 0.15 && R.hops[k] <= 3) { people.push(k); p.cur.forEach((c) => cos.add(c)); }
  });
  return { cos, people };
}
function pickDemoPerson() {
  // someone unhappy with their network for whom hidden ties open a target company
  let best = 0, bq = 0;
  for (let i = 0; i < P.length; i++) {
    if (P[i].sat > 3) continue;
    for (const c of P[i].targets) {
      const w = bestToCompany(i, c, true), wo = bestToCompany(i, c, false);
      if (w && (!wo || wo.q < w.q / 2) && w.nodes.length <= 4 && w.q > bq) { bq = w.q; best = i; }
    }
  }
  return best;
}

/* ---------------- person ---------------- */
function setMe(i) {
  if (i < 0 || i == null) return;
  ME = i; LAST_PATH = null; LAST_Q = null; POS = new Map(); PREV_STATS = null; HOVER = -1;
  VIEW = { x: -420, y: -420, w: 840 }; setView();
  history.replaceState(null, "", "#" + P[i].id);
  const p = P[i];
  $("#who").value = `${p.name} · ${tr(p.role)} · ${trCity(p.city)} (${p.id})`;
  const dec = ADJ[i].filter((e) => e.k === "d").length, hid = ADJ[i].filter((e) => e.k === "i").length;
  const trust = ADJ[i].filter((e) => e.trust === "Sí").length;
  $("#me").innerHTML = `
    <div><div class="k">${esc(p.id)} · ${esc(p.city)} · ${esc(p.org)}</div>
      <div class="big">${esc(p.name)} — ${esc(p.role)}</div>
      <div class="chips">${p.goals.map((g) => `<span class="chip v">${esc(g)}</span>`).join("")}</div></div>
    <div><div class="k">Looking for</div><div class="small">${esc(short(p.seeks, 170)) || "<span class=muted>—</span>"}</div></div>
    <div><div class="k">Network today</div>
      <div class="small">Satisfaction <b>${p.sat}/5</b> · comfort networking <b>${p.comf}/5</b></div>
      <div class="small"><b>${dec}</b> declared contacts · <b>${trust}</b> they'd ask for help · <b style="color:var(--teal)">${hid}</b> hidden ex-colleagues</div>
      <div class="small muted">Target companies: ${p.targets.map(coName).map(esc).join(", ") || "—"}</div></div>`;
  renderReach(); renderTwins(); buildStack(); renderMatches(); renderPastEvents();
  setupLocalSelect();
}

function personLine(p) {
  return `${p.name} — ${p.role} (${p.sen}, ${p.sector}, ${p.city}). Organisation: ${p.org}. Current company: ${p.cur.map(coName).join(", ") || "—"}. Goals: ${p.goals.join("; ")}. Looking for: ${short(p.seeks, 300)}. Can mentor on: ${short(p.mentor, 200)}. What makes them reply to strangers: ${short(p.answers, 200)}.`;
}

/* ---------------- 1. REACH ---------------- */
const WARM = 0.15; // a chain is "warm" when the product of tie strengths is above this (assumption, tunable)
const q2 = (x) => (Math.round(x * 100 + 1e-6) / 100).toFixed(2);
const REL_EN = { "Se conocieron en eventos o comunidades del sector": "met at industry events", "Amigos/as o conocidos/as de la ciudad": "friends in the city",
  "Contacto online sin trato": "online contact only", "Recruiter y candidato/a": "recruiter & candidate", "Cliente o proveedor": "client / supplier",
  "Excompañeros/as": "ex-colleagues", "Compañeros/as de estudios": "classmates", "Compañeros/as de trabajo ahora": "work together now",
  "Excompañeros/as (inferido)": "hidden ex-colleagues" };
const REC_EN = { "Este mes": "talked this month", "Hace 1-6 meses": "talked 1–6 months ago", "Hace 6-12 meses": "talked 6–12 months ago",
  "Hace 1-3 años": "talked 1–3 years ago", "Hace más de 3 años": "talked 3+ years ago" };
const relEn = (l) => REL_EN[l] || l;
const uniq = (a) => a.filter((x, k) => a.indexOf(x) === k);
const sgn = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2);
const partsTxt = (e) => (e.why || []).map(([l, v]) => `${esc(l)} ${sgn(v)}`).join(" · ");

/* Shortest path = fewest hops; among equally short ones, the strongest. Used to show "shortest ≠ warmest". */
function shortestFrom(src, inf = USE_INF, maxH = 4) {
  const key = "s" + src + "|" + inf;
  if (cache.has(key)) return cache.get(key);
  const n = P.length, hops = new Int8Array(n).fill(-1), bq = new Float64Array(n), prev = new Int16Array(n).fill(-1), prevE = new Array(n);
  hops[src] = 0; bq[src] = 1;
  let layer = [src];
  for (let h = 1; h <= maxH && layer.length; h++) {
    const next = [];
    for (const u of layer) for (const e of ADJ[u]) {
      if (e.k === "i" && !inf) continue;
      const v = e.j;
      if (hops[v] === -1) { hops[v] = h; next.push(v); }
      if (hops[v] === h && bq[u] * e.s > bq[v]) { bq[v] = bq[u] * e.s; prev[v] = u; prevE[v] = e; }
    }
    layer = next;
  }
  const S = { hops, prev, prevE, q: (k) => bq[k] };
  cache.set(key, S);
  return S;
}
function sPathTo(S, t) {
  if (S.hops[t] < 0) return null;
  const nodes = [t], edges = [];
  let x = t;
  while (S.prev[x] >= 0) { edges.unshift(S.prevE[x]); x = S.prev[x]; nodes.unshift(x); }
  return { nodes, edges, q: S.q(t) };
}
function shortestToCompany(src, co, inf = USE_INF) {
  const S = shortestFrom(src, inf);
  let best = null;
  for (const t of EMP[co] || []) {
    if (t === src || S.hops[t] < 0) continue;
    const p = sPathTo(S, t);
    if (!best || p.nodes.length < best.nodes.length || (p.nodes.length === best.nodes.length && p.q > best.q)) best = p;
  }
  return best;
}
const samePath = (a, b) => a && b && a.nodes.join() === b.nodes.join();

function autoTarget(i) {
  // prefer a target company reachable only thanks to hidden ties, else the warmest reachable one
  let best = null, bs = -1;
  for (const c of uniq(P[i].targets)) {
    const w = bestToCompany(i, c, true), wo = bestToCompany(i, c, false);
    if (!w) continue;
    const s = w.q + (!wo ? 1 : 0) + (wo && !samePath(w, shortestToCompany(i, c, true)) ? 0.5 : 0);
    if (s > bs) { bs = s; best = c; }
  }
  return best;
}

function renderReach() {
  const p = P[ME], sel = $("#target-co");
  const tg = uniq(p.targets);
  const others = Object.keys(EMP).filter((c) => !tg.includes(c) && EMP[c].some((t) => t !== ME)).sort((a, b) => coName(a).localeCompare(coName(b)));
  const inside = (c) => (EMP[c] || []).filter((t) => t !== ME).length;
  sel.innerHTML = (tg.length ? `<optgroup label="Your target companies">${tg.map((c) => `<option value="${c}" ${inside(c) ? "" : "disabled"}>${esc(coName(c))}${inside(c) ? ` · ${inside(c)} inside` : " · nobody inside yet"}</option>`).join("")}</optgroup>` : "")
    + `<optgroup label="Other companies with people inside">${others.map((c) => `<option value="${c}">${esc(coName(c))} · ${inside(c)} inside</option>`).join("")}</optgroup>`;
  const firstOk = (LAST_PATH && LAST_PATH.co) || tg.find((c) => inside(c));
  if (firstOk) sel.value = firstOk;
  renderReachMe(); renderWorth(); renderReachStats();
  if (!LAST_PATH) $("#path-out").innerHTML = `<h2>Warmest path</h2><p class="muted small">Pick a company above, or click anyone in the graph.</p>`;
  renderGraph();
}

function renderReachMe() {
  const p = P[ME];
  const dots = [1, 2, 3, 4, 5].map((k) => `<i class="${k <= p.sat ? "on" : ""}"></i>`).join("");
  const tg = uniq(p.targets).map((c) => {
    const ins = (EMP[c] || []).filter((t) => t !== ME).length, w = ins ? bestToCompany(ME, c) : null;
    const warm = w && w.q >= WARM;
    const st = !ins ? "nobody inside yet" : !w ? "no path yet" : `${warm ? "warm" : "cold"} path · ${q2(w.q)}`;
    return `<button class="tco ${warm ? "warm" : ""}" data-co="${c}" ${ins ? "" : "disabled"}><span><b>${esc(coName(c))}</b><small>${esc(short((D.companies[c] || {}).d, 42))}</small></span><em>${st}</em></button>`;
  }).join("");
  const hid = ADJ[ME].filter((e) => e.k === "i");
  $("#reach-me").innerHTML = `
    <div class="who-card"><div class="av">${esc(initials(p.name))}</div><div><b class="nm">${esc(p.name)}</b><div class="muted small">${esc(p.role)} · ${esc(p.city)}</div></div></div>
    ${p.sitd ? `<div><div class="k">In their words</div><div class="small">${esc(short(p.sitd, 170))}</div></div>` : ""}
    ${p.seeks ? `<div><div class="k">Looking for</div><div class="small quote-i">“${esc(short(p.seeks, 160))}”</div></div>` : ""}
    <div class="chips">${p.goals.map((g) => `<span class="chip v">${esc(g)}</span>`).join("")}</div>
    <div class="rate"><span class="muted small">Rates their network</span><span class="dots" role="img" aria-label="${p.sat} out of 5">${dots}</span><b>${p.sat}/5</b></div>
    <div><div class="k">Target companies</div><div class="tcos">${tg || `<span class="muted small">None listed.</span>`}</div></div>
    ${hid.length ? `<div class="hidbox ${USE_INF ? "" : "off"}"><div class="k" style="color:var(--teal)">Hidden ties found · ${hid.length}</div>
      ${hid.map((e) => `<button class="hid" data-k="${e.j}"><b>${esc(P[e.j].name)}</b><span>${esc(e.ctx)} — not in their contacts</span></button>`).join("")}</div>` : ""}`;
  const circ = (p.ev || []).map((c) => {
    const others = CIRCLES[c].filter((k) => k !== ME), fresh = others.filter((k) => !knows(ME, k));
    return { c, others, fresh };
  }).filter((x) => x.others.length).sort((a, b) => b.fresh.length - a.fresh.length);
  if (circ.length) $("#reach-me").insertAdjacentHTML("beforeend", `<div class="evbox"><div class="k" style="color:var(--pink)">Event circles · ${circ.length}</div>
    ${circ.map((x, n) => `<button class="evc-b" data-i="${n}"><b>${esc(x.c)}</b><span>${x.others.length} people go · ${x.fresh.length} you haven't met</span></button>`).join("")}</div>`);
  $$("#reach-me .evc-b").forEach((b) => (b.onclick = () => {
    const c = circ[+b.dataset.i].c, R = bestFrom(ME);
    const pick = CIRCLES[c].filter((k) => k !== ME && !knows(ME, k)).sort((x, y) => matchScore(ME, y, false).sc * Math.sqrt(R.q(y) || 0.01) - matchScore(ME, x, false).sc * Math.sqrt(R.q(x) || 0.01))[0];
    if (pick !== undefined) findPathToPerson(pick);
  }));
  $$("#reach-me .tco").forEach((b) => (b.onclick = () => { $("#target-co").value = b.dataset.co; findPathToCompany(b.dataset.co); }));
  $$("#reach-me .hid").forEach((b) => (b.onclick = () => { if (!USE_INF) { $("#use-inferred").checked = true; USE_INF = true; } findPathToPerson(+b.dataset.k); }));
}

function renderWorth() {
  const R = bestFrom(ME);
  const list = P.map((_, j) => j).filter((j) => j !== ME && R.q(j) >= WARM && R.hops[j] <= 3)
    .map((j) => { const m = matchScore(ME, j, false); return { j, m, sc: m.sc * Math.sqrt(R.q(j)) }; })
    .sort((a, b) => b.sc - a.sc).slice(0, 3);
  $("#worth").innerHTML = list.map(({ j, m }) => {
    const b = P[j], path = pathTo(R, j), via = path.nodes.length > 2 ? `via ${esc(first(P[path.nodes[1]]))}` : "you know them";
    return `<button class="worth" data-k="${j}"><div class="wtop"><b>${esc(b.name)}</b><span class="qv">${q2(path.q)}</span></div>
      <div class="small">${esc(short(b.role, 60))} · ${esc(b.cur.map(coName).join(", ") || b.org)}</div>
      <div class="chips">${m.why.slice(0, 2).map(([t, k]) => `<span class="chip ${k}">${esc(t)}</span>`).join("")}<span class="chip">${via}</span></div></button>`;
  }).join("") || `<p class="muted small">Nobody within warm reach yet — try Match or Events.</p>`;
  $$("#worth .worth").forEach((b) => (b.onclick = () => findPathToPerson(+b.dataset.k)));
}

let PREV_STATS = null;
function renderReachStats() {
  const tg = uniq(P[ME].targets);
  const w = reachStats(ME, true), wo = reachStats(ME, false);
  const tw = tg.filter((c) => { const x = bestToCompany(ME, c, true); return x && x.q >= WARM; }).length;
  const two = tg.filter((c) => { const x = bestToCompany(ME, c, false); return x && x.q >= WARM; }).length;
  const dec = ADJ[ME].filter((e) => e.k === "d").length, hid = ADJ[ME].filter((e) => e.k === "i").length;
  const cur = { direct: dec + (USE_INF ? hid : 0), people: (USE_INF ? w : wo).people.length, cos: (USE_INF ? w : wo).cos.size, tg: USE_INF ? tw : two };
  $("#reach-stats").innerHTML = `
    <div class="stat"><b data-n="direct">${cur.direct}</b><span>direct contacts (${dec} declared${hid ? ` + ${hid} hidden${USE_INF ? "" : ", switched off"}` : ""})</span></div>
    <div class="stat"><b><span class="muted">${wo.people.length} →</span> <span data-n="people" style="color:var(--teal)">${cur.people}</span></b><span>people within warm reach (declared → with hidden ties)</span></div>
    <div class="stat"><b><span class="muted">${wo.cos.size} →</span> <span data-n="cos" style="color:var(--teal)">${cur.cos}</span></b><span>companies within warm reach</span></div>
    <div class="stat"><b><span data-n="tg" style="color:var(--amber)">${cur.tg}</span> / ${tg.length}</b><span>target companies with a warm path</span></div>`;
  if (PREV_STATS && PREV_STATS.me === ME) for (const k of Object.keys(cur)) countUp($(`#reach-stats [data-n="${k}"]`), PREV_STATS[k], cur[k]);
  PREV_STATS = { ...cur, me: ME };
}
function countUp(el, from, to) {
  if (!el || from === to) return;
  const t0 = performance.now(), d = 600;
  el.classList.add("bump");
  const f = (now) => { const t = Math.min(1, (now - t0) / d); el.textContent = Math.round(from + (to - from) * t); if (t < 1) requestAnimationFrame(f); else el.classList.remove("bump"); };
  requestAnimationFrame(f);
}

function findPathToCompany(co) {
  if (!co) return;
  LAST_Q = { co };
  history.replaceState(null, "", "#" + P[ME].id + ":" + co);
  if (P[ME].cur.includes(co)) { $("#path-out").innerHTML = `<h2>Warmest path</h2><p>You already work at ${esc(coName(co))}.</p>`; return; }
  showPath(bestToCompany(ME, co), coName(co), bestToCompany(ME, co, !USE_INF), co, shortestToCompany(ME, co));
}
function findPathToPerson(t) {
  LAST_Q = { p: t };
  showPath(pathTo(bestFrom(ME), t), P[t].name, pathTo(bestFrom(ME, !USE_INF), t), P[t].cur[0], sPathTo(shortestFrom(ME), t));
}
function showPath(path, label, alt, co, sp) {
  LAST_PATH = path ? { ...path, co, sp: samePath(path, sp) ? null : sp, label } : null;
  const out = $("#path-out");
  if (!path) {
    out.innerHTML = `<h2>Warmest path</h2><div class="hop"><b>No path to ${esc(label)} yet.</b><br><span class="muted small">Nobody you know (up to 4 steps) connects there. Try <button class="link" onclick="showTab('match')">Match</button> or <button class="link" onclick="showTab('events')">Events</button> to open a first door.</span></div>`;
    renderGraph(); return;
  }
  const n = path.nodes, mid = n[1], tgt = n[n.length - 1], direct = n.length === 2;
  const hops = n.map((k, i) => {
    const q = P[k], cls = i === 0 ? "you" : i === n.length - 1 ? "tgt" : "";
    const box = `<div class="hop ${cls}"><span class="av s">${esc(initials(q.name))}</span><div><b>${i === 0 ? "You" : esc(q.name)}</b><div class="muted small">${esc(short(q.role, 70))} · ${esc(q.cur.map(coName).join(", ") || q.org)}</div>
      ${i > 0 && q.answers ? `<div class="small quote-i">Replies when: “${esc(short(q.answers, 110))}”</div>` : ""}</div></div>`;
    if (i === n.length - 1) return box;
    const e = path.edges[i];
    return box + `<div class="link-info ${e.k === "i" ? "inf" : ""}"><div><b class="sv">${q2(e.s)}</b> ${esc(relEn(e.lab))} · ${esc(short(e.ctx, 50))}</div><div class="parts">${partsTxt(e)}</div></div>`;
  }).join("");
  const s = LAST_PATH.sp;
  const cmp = s ? `<div class="cmp"><div class="c warm"><span>Warmest${direct ? " (direct)" : ` · via ${esc(first(P[mid]))}`}</span><b>${q2(path.q)}</b><small>${path.edges.map((e) => q2(e.s)).join(" × ")}</small></div>
      <div class="c short"><span>Shortest${s.nodes.length === 2 ? " · message directly" : ` · via ${esc(first(P[s.nodes[1]]))}`}</span><b>${q2(s.q)}</b><small>${s.nodes.length - 1} step${s.nodes.length > 2 ? "s" : ""}</small></div></div>
      <p class="small"><b>Shortest is not warmest.</b> ${s.nodes.length === 2 ? `You could message ${esc(first(P[s.nodes[1]]))} directly, but that tie is weak.` : "The short route runs through weak ties."} Going through ${esc(first(P[mid]))} is more likely to hold.</p>`
    : `<div class="cmp"><div class="c warm"><span>Chain strength</span><b>${q2(path.q)}</b><small>${path.edges.map((e) => q2(e.s)).join(" × ")}</small></div></div>`;
  const hasInf = path.edges.some((e) => e.k === "i");
  const altTxt = USE_INF
    ? (hasInf ? (alt ? `Without hidden ties the best chain is only <b>${q2(alt.q)}</b>.` : `<b>Without the hidden ex-colleague tie there is no path at all.</b>`) : "")
    : (alt && alt.q > path.q + 0.005 ? `Turning on hidden ties gives a stronger chain: <b>${q2(alt.q)}</b>.` : "");
  const head = direct ? `Message ${esc(first(P[tgt]))} directly` : `Ask ${esc(first(P[mid]))} for the intro`;
  const sub = !direct && path.edges[1] ? `${esc(first(P[mid]))} and ${esc(first(P[n[2]]))}: ${esc(relEn(path.edges[1].lab))}${path.edges[1].last ? " · " + esc(REC_EN[path.edges[1].last] || path.edges[1].last) : ""}` : "";
  out.innerHTML = `<div class="k">Warmest path to ${esc(label)}</div><h2 class="ph">${head}</h2>${sub ? `<p class="muted small" style="margin:0">${sub}</p>` : ""}
    <div class="chain">${hops}</div>${cmp}${altTxt ? `<p class="small hidnote">${altTxt}</p>` : ""}
    ${(() => { const sh = sharedEv(ME, tgt); return sh.length ? `<p class="small evnote">You and ${esc(first(P[tgt]))} are in the same event circle: <b>${esc(sh[0])}</b>. Mention it, it gives a warm reason to talk.</p>` : ""; })()}
    <button class="primary wide" id="ask-intro">${direct ? `Write to ${esc(first(P[tgt]))}` : `Ask ${esc(first(P[mid]))} for the intro`}</button>`;
  $("#ask-intro").onclick = () => askIntro(path, co);
  renderGraph();
}

function askIntro(path, co) {
  const me = P[ME], n = path.nodes, direct = n.length === 2, v = P[n[1]], t = P[n[n.length - 1]], e = path.edges[0];
  const ctx = `Target company: ${coName(co) || "—"}. Chain: ${n.map((k) => P[k].name).join(" → ")}. How sender knows ${direct ? "recipient" : "intermediary"}: ${relEn(e.lab)}, ${e.ctx}${e.last ? ", " + (REC_EN[e.last] || e.last) : ""}. Sender's challenge: ${short(me.chal, 250)}${sharedEv(ME, n[n.length - 1]).length ? `. Sender and target both go to sector events: ${sharedEv(ME, n[n.length - 1]).join(", ")} (mention it as common ground)` : ""}`;
  // simulated replies, from each person's own survey answers
  const sim = () => {
    if (direct) { const [ok, why] = acceptance(n[1], ME, matchScore(ME, n[1]).sc); return [{ ok, txt: ok ? `${first(t)} replied: yes, let's talk.` : `${first(t)} hasn't replied yet.`, why }]; }
    const e2 = path.edges[1], fwd = e2.s >= 0.4 || e2.trust === "Sí" || e2.trust === "Quizá";
    const [ok, why] = acceptance(n[n.length - 1], ME, matchScore(ME, n[n.length - 1]).sc);
    return [{ ok: fwd, txt: fwd ? `${first(v)} forwarded your note to ${first(P[n[2]])}.` : `${first(v)} says it's not a good moment to ask ${first(P[n[2]])}.`,
      why: `${first(v)} ↔ ${first(P[n[2]])}: strength ${q2(e2.s)}, ${REC_EN[e2.last] || "ex-colleagues"}.` },
      ...(fwd ? [{ ok, txt: ok ? `${first(t)} said yes to a 15-minute call.` : `${first(t)} hasn't answered yet.`, why }] : [])];
  };
  const steps = direct ? [`Write to ${first(t)}`, `${first(t)} replies`, "Coffee or call"] : [`Ask ${first(v)}`, `${first(v)} forwards`, `${first(t)} opts in`, "Coffee or call"];
  if (direct) writer({ title: `Message to ${t.name}`, sub: ctx, kind: "first", from: personLine(me), to: personLine(t), context: ctx, lang: me.lang, steps, sim,
    fallback: () => `Hola ${first(t)}, ¿qué tal? Hace tiempo que no hablamos (${e.ctx}). Estoy intentando ${goalPhrase(me)} y he visto que estás en ${coName(co) || t.role}. ¿Te vendría bien un café o una llamada de 20 minutos estas semanas? Me ayudaría mucho tu punto de vista.`,
    fallbackEn: () => `Hi ${first(t)}, how are you? It's been a while since we talked (${tr(e.ctx)}). I'm trying to ${goalPhraseEn(me)} and saw you're at ${coName(co) || tr(t.role)}. Would a coffee or a 20-minute call work for you in the next few weeks? Your view would really help me.` });
  else writer({ title: `Intro via ${v.name} → ${t.name}`, sub: ctx, kind: "intro", from: personLine(me), via: personLine(v), to: personLine(t), context: ctx, lang: me.lang, steps, sim,
    label1: `To ${v.name}`, label2: `For ${first(v)} to forward to ${t.name}`,
    second: { kind: "blurb", fallback: () => `${first(t)}, te presento a ${first(me)}: ${me.role.toLowerCase()} en ${me.city}. Quiere ${goalPhrase(me)} y ${co ? "le interesa mucho " + coName(co) : "valora mucho tu experiencia"}. ¿Os vendría bien 15 minutos de café o llamada?`,
      fallbackEn: () => `${first(t)}, meet ${first(me)}: ${tr(me.role).toLowerCase()} in ${trCity(me.city)}. ${first(me)} wants to ${goalPhraseEn(me)} and ${co ? "is very interested in " + coName(co) : "really values your experience"}. Would 15 minutes for a coffee or a call work?` },
    fallback: () => `Hola ${first(v)}, ¿qué tal todo? Te escribo con una petición concreta: estoy intentando ${goalPhrase(me)} y me encantaría hablar 20 minutos con ${t.name} (${t.role}${co ? ", en " + coName(co) : ""}). Sé que os conocéis. ¿Te importaría presentarnos? Abajo te dejo un texto corto para que solo tengas que reenviarlo. Y si no te encaja, cero problema. ¡Gracias!`,
    fallbackEn: () => `Hi ${first(v)}, how's everything? I have a specific ask: I'm trying to ${goalPhraseEn(me)} and would love 20 minutes with ${t.name} (${tr(t.role)}${co ? ", at " + coName(co) : ""}). I know you two know each other. Would you mind introducing us? Below is a short note so you only need to forward it. And if it doesn't feel right, no problem at all. Thanks!` });
}
function goalPhraseEn(p) {
  const g = p.goals[0] || "";
  const map = { "Cambiar de trabajo": "change jobs", "Cambiar de sector": "change sector", "Encontrar mentor/a": "find someone to guide me",
    "Preparar entrevistas con alguien de dentro": "prepare for interviews with someone on the inside", "Conseguir clientes": "win new clients",
    "Aprender de gente de mi sector": "learn from people in my sector", "Conocer gente en mi ciudad": "meet people in my field in " + trCity(p.city) };
  return map[g] || "take a next step in my career";
}
function goalPhrase(p) {
  const g = p.goals[0] || "";
  const map = { "Cambiar de trabajo": "cambiar de trabajo", "Cambiar de sector": "cambiar de sector", "Encontrar mentor/a": "encontrar a alguien que me oriente",
    "Preparar entrevistas con alguien de dentro": "preparar entrevistas con alguien de dentro", "Conseguir clientes": "conseguir nuevos clientes",
    "Aprender de gente de mi sector": "aprender de gente de mi sector", "Conocer gente en mi ciudad": "conocer a gente del sector en " + p.city };
  return map[g] || "dar un paso en mi carrera";
}

/* ---------- graph: radial ego layout, animated, pan/zoom ---------- */
let POS = new Map(), RAF = 0, VIEW = { x: -420, y: -420, w: 840 }, HOVER = -1;
function computeLayout() {
  const R = bestFrom(ME), path = LAST_PATH, sp = path && path.sp;
  const ring1 = uniq(ADJ[ME].filter((e) => USE_INF || e.k !== "i").map((e) => e.j)).sort((a, b) => a - b);
  let ring2 = P.map((_, k) => k).filter((k) => R.hops[k] === 2 && isFinite(R.cost[k])).sort((a, b) => R.cost[a] - R.cost[b]).slice(0, 30);
  const extraNodes = uniq([...(path ? path.nodes : []), ...(sp ? sp.nodes : [])]).filter((k) => k !== ME && !ring1.includes(k) && !ring2.includes(k));
  ring2 = ring2.concat(extraNodes.filter((k) => R.hops[k] === 2));
  const ring3 = extraNodes.filter((k) => R.hops[k] !== 2);
  const pos = new Map([[ME, [0, 0, 0]]]), n1 = Math.max(ring1.length, 1);
  ring1.forEach((k, i) => { const a = (i / n1) * 2 * Math.PI - Math.PI / 2; pos.set(k, [175 * Math.cos(a), 175 * Math.sin(a), a]); });
  const placeAround = (list, radius, spreadBase) => {
    const groups = new Map();
    list.forEach((k) => { const par = pos.has(R.prev[k]) ? R.prev[k] : -1; (groups.get(par) || groups.set(par, []).get(par)).push(k); });
    let orphan = 0;
    for (const [par, kids] of groups) {
      const pa = par >= 0 ? pos.get(par)[2] : Math.PI / 2 + (orphan++ * 0.5), spread = Math.min(spreadBase, ((2 * Math.PI) / n1) * 0.85);
      kids.forEach((k, i) => { const a = pa + (kids.length === 1 ? 0 : (i / (kids.length - 1) - 0.5) * spread); pos.set(k, [radius * Math.cos(a), radius * Math.sin(a), a]); });
    }
  };
  placeAround(ring2, 320, 0.9); placeAround(ring3, 395, 0.4);
  // nodes reachable only through hidden ties (teal halo)
  const Rd = bestFrom(ME, false), newR = new Set();
  if (USE_INF) for (const k of pos.keys()) if (k !== ME && R.q(k) >= WARM && !(Rd.q(k) >= WARM)) newR.add(k);
  return { R, path, sp, ring1, pos, newR, tgtCo: path ? path.co : $("#target-co").value };
}
function renderGraph(animate = true) {
  const L = computeLayout(), from = new Map(POS), t0 = performance.now(), dur = animate ? 520 : 0;
  cancelAnimationFrame(RAF);
  const step = (now) => {
    const t = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - Math.pow(1 - t, 3), cur = new Map(), alpha = new Map();
    for (const [k, [x, y, a]] of L.pos) {
      const f = from.get(k) || [x * 0.35, y * 0.35];
      cur.set(k, [f[0] + (x - f[0]) * e, f[1] + (y - f[1]) * e, a]);
      alpha.set(k, from.has(k) ? 1 : e);
    }
    drawGraph(L, cur, alpha);
    if (t < 1) RAF = requestAnimationFrame(step); else POS = L.pos;
  };
  RAF = requestAnimationFrame(step);
  $("#graph-sub").textContent = `${L.ring1.length} people you know · ${L.pos.size - L.ring1.length - 1} of their contacts shown`;
}
function drawGraph(L, cur, alpha) {
  const { R, path, sp, ring1, newR, tgtCo } = L, shown = [...cur.keys()], shownSet = new Set(shown);
  const key = (a, b) => (a < b ? a + "-" + b : b + "-" + a);
  const pE = new Set(), sE = new Set();
  if (path) path.nodes.slice(1).forEach((k, i) => pE.add(key(path.nodes[i], k)));
  if (sp) sp.nodes.slice(1).forEach((k, i) => sE.add(key(sp.nodes[i], k)));
  const onPath = new Set([...(path ? path.nodes : []), ...(sp ? sp.nodes : [])]);
  let base = `<circle r="175" class="ring"/><circle r="320" class="ring"/>`, alt = "", warm = "", badges = "";
  const drawn = new Set();
  for (const a of shown) for (const e of ADJ[a]) {
    if (!shownSet.has(e.j) || (e.k === "i" && !USE_INF)) continue;
    const kk = key(a, e.j);
    if (drawn.has(kk)) continue;
    drawn.add(kk);
    const isP = pE.has(kk), isS = sE.has(kk);
    const egoish = a === ME || e.j === ME || R.prev[e.j] === a || R.prev[a] === e.j;
    if (!egoish && !isP && !isS) continue;
    const [x1, y1] = cur.get(a), [x2, y2] = cur.get(e.j), op = Math.min(alpha.get(a), alpha.get(e.j));
    const c = `x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"`;
    if (isP) {
      warm += `<line ${c} class="warm-glow" stroke-width="${10 + e.s * 14}"/><line ${c} class="warm-line" stroke-width="${3 + e.s * 5}"/><line ${c} class="warm-flow"/>`;
      badges += badge((x1 + x2) / 2, (y1 + y2) / 2, q2(e.s), "bw");
    } else if (isS) {
      alt += `<line ${c} class="short-line"/>`;
      badges += badge((x1 + x2) / 2, (y1 + y2) / 2, q2(e.s), "bs");
    } else {
      base += `<line ${c} data-a="${a}" data-b="${e.j}" class="edge ${e.k === "i" ? "hid-e" : ""} ${path ? "dim" : ""}" stroke-width="${(1 + e.s * 6).toFixed(1)}" style="opacity:${((0.25 + e.s * 0.6) * op).toFixed(2)}"/>`;
    }
  }
  let nodes = "";
  for (const k of shown) {
    const [x, y, a] = cur.get(k), p = P[k], isMe = k === ME, atT = tgtCo && p.cur.includes(tgtCo);
    const r = isMe ? 22 : ring1.includes(k) || onPath.has(k) ? 10 : 6.5;
    const cls = ["node", isMe ? "me" : "", onPath.has(k) ? "on" : "", atT ? "tgt" : "", newR.has(k) ? "new" : "", path && !onPath.has(k) && !isMe ? "dim" : "",
      ADJ[ME].some((e) => e.j === k && e.k === "i") ? "hidn" : ""].join(" ");
    let g = `<g class="${cls}" data-k="${k}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})" style="opacity:${alpha.get(k).toFixed(2)}">`;
    if (newR.has(k)) g += `<circle r="${r + 7}" class="halo"/>`;
    if (!isMe && sharedEv(ME, k).length) g += `<circle cx="${(r * 0.75).toFixed(1)}" cy="${(-r * 0.75).toFixed(1)}" r="4.5" class="evdot"/>`;
    g += `<circle r="${r}" class="dotc"/>`;
    if (isMe) g += `<text y="5" text-anchor="middle" class="me-t">${esc(initials(p.name))}</text>`;
    else if (ring1.includes(k) || onPath.has(k) || k === HOVER) {
      const right = Math.cos(a) >= 0;
      g += `<text x="${right ? r + 6 : -r - 6}" y="4" text-anchor="${right ? "start" : "end"}" class="${onPath.has(k) ? "lab-on" : ""}">${esc(p.name)}</text>`;
      if (onPath.has(k) && atT) g += `<text x="${right ? r + 6 : -r - 6}" y="19" text-anchor="${right ? "start" : "end"}" class="lab-sub">${esc(coName(tgtCo))}</text>`;
    }
    nodes += g + "</g>";
  }
  if (!ring1.length) nodes += `<text y="70" text-anchor="middle" fill="#9aa0c3">No contacts in the data yet — try the Match tab.</text>`;
  $("#graph").innerHTML = `<g id="gview">${base}${alt}${warm}${nodes}${badges}</g>`;
  if (HOVER >= 0) hl(HOVER);
}
const badge = (x, y, t, cls) => `<g class="badge ${cls}" transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><rect x="-19" y="-11" width="38" height="22" rx="6"/><text y="4" text-anchor="middle">${t}</text></g>`;
function hl(k) {
  const svg = $("#graph");
  svg.classList.toggle("hovering", k >= 0);
  svg.querySelectorAll(".hlx").forEach((el) => el.classList.remove("hlx"));
  if (k < 0) return;
  svg.querySelectorAll(`.edge[data-a="${k}"], .edge[data-b="${k}"]`).forEach((el) => {
    el.classList.add("hlx");
    svg.querySelectorAll(`.node[data-k="${el.dataset.a}"], .node[data-k="${el.dataset.b}"]`).forEach((n) => n.classList.add("hlx"));
  });
  svg.querySelectorAll(`.node[data-k="${k}"], .node[data-k="${ME}"]`).forEach((n) => n.classList.add("hlx"));
}
function setView() { $("#graph").setAttribute("viewBox", `${VIEW.x.toFixed(1)} ${VIEW.y.toFixed(1)} ${VIEW.w.toFixed(1)} ${VIEW.w.toFixed(1)}`); }
function zoom(f, cx = VIEW.x + VIEW.w / 2, cy = VIEW.y + VIEW.w / 2) {
  const w = Math.max(260, Math.min(1400, VIEW.w * f)), r = w / VIEW.w;
  VIEW = { x: cx - (cx - VIEW.x) * r, y: cy - (cy - VIEW.y) * r, w }; setView();
}
function setupGraphControls() {
  const svg = $("#graph");
  const toSvg = (ev) => { const b = svg.getBoundingClientRect(); return [VIEW.x + ((ev.clientX - b.left) / b.width) * VIEW.w, VIEW.y + ((ev.clientY - b.top) / b.height) * VIEW.w]; };
  const nodeOf = (ev) => { const g = ev.target.closest && ev.target.closest(".node"); return g ? +g.dataset.k : -1; };
  let drag = null;
  svg.addEventListener("wheel", (ev) => { ev.preventDefault(); const [x, y] = toSvg(ev); zoom(ev.deltaY > 0 ? 1.12 : 1 / 1.12, x, y); }, { passive: false });
  svg.addEventListener("pointerdown", (ev) => { drag = { x: ev.clientX, y: ev.clientY, vx: VIEW.x, vy: VIEW.y, moved: false }; });
  window.addEventListener("pointerup", () => setTimeout(() => (drag = null), 0));
  svg.addEventListener("pointermove", (ev) => {
    if (drag && (ev.buttons & 1)) {
      const b = svg.getBoundingClientRect(), dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
      if (drag.moved) { VIEW.x = drag.vx - (dx / b.width) * VIEW.w; VIEW.y = drag.vy - (dy / b.height) * VIEW.w; setView(); hideTip(); return; }
    }
    const k = nodeOf(ev);
    if (k !== HOVER) { HOVER = k; hl(k); }
    if (k < 0) return hideTip();
    const p = P[k], e = ADJ[ME].find((x) => x.j === k && (USE_INF || x.k !== "i")), R = bestFrom(ME);
    let html = `<b>${esc(p.name)}</b><br>${esc(p.role)}<br><span class="muted">${esc(p.city)} · ${esc(p.cur.map(coName).join(", ") || p.org)}</span>`;
    if (k === ME) html += `<br><span class="muted">That's you.</span>`;
    else if (e) html += `<div class="tt-s"><b>${q2(e.s)}</b> ${esc(relEn(e.lab))}<br><span class="muted">${esc(e.ctx)}</span><br>${partsTxt(e)}</div>`;
    else if (isFinite(R.cost[k])) { const pp = pathTo(R, k); html += `<div class="tt-s">best chain <b>${q2(pp.q)}</b> · ${pp.nodes.length - 1} steps via ${esc(first(P[pp.nodes[1]]))}</div>`; }
    const sh = k !== ME ? sharedEv(ME, k) : [];
    if (sh.length) html += `<div class="tt-ev">Same event circle: ${sh.map((c) => esc(c)).join(", ")}</div>`;
    html += k !== ME ? `<div class="muted small">Click to find the warmest way in</div>` : "";
    showTip(ev, html);
  });
  svg.addEventListener("pointerleave", () => { HOVER = -1; hl(-1); hideTip(); });
  svg.addEventListener("click", (ev) => { if (drag && drag.moved) return; const k = nodeOf(ev); if (k >= 0 && k !== ME) findPathToPerson(k); });
  $("#zoom-in").onclick = () => zoom(1 / 1.25);
  $("#zoom-out").onclick = () => zoom(1.25);
  $("#zoom-reset").onclick = () => { VIEW = { x: -420, y: -420, w: 840 }; setView(); };
}
function showTip(ev, html) { const t = $("#tip"); t.innerHTML = html; t.hidden = false; const w = t.offsetWidth; t.style.left = Math.min(ev.clientX + 14, innerWidth - w - 8) + "px"; t.style.top = ev.clientY + 14 + "px"; }
function hideTip() { $("#tip").hidden = true; }

/* ---------------- 2. MATCH ---------------- */
function matchScore(i, j, withGraph = true) {
  const a = P[i], b = P[j], why = [];
  const text = Math.min(D.sim[i][j] / 18, 1);
  let sc = 0.45 * text;
  if (text >= 0.45) why.push(["Profile fits what you described", "v"]);
  const atT = b.cur.filter((c) => a.targets.includes(c));
  if (atT.length) { sc += 0.35; why.push([`Works at ${coName(atT[0])} — on your list`, "a"]); }
  const evs = sharedEv(i, j);
  if (evs.length && !knows(i, j)) { sc += 0.06; why.push([`Same event circle · ${tr(evs[0])}`, "e"]); }
  if (a.goals.includes("Cambiar de trabajo") && hires(b)) { sc += 0.15; why.push([b.hiring.includes("ahora") ? "Hiring now" : "Hiring in the next 6 months", "a"]); }
  else if (a.goals.includes("Cambiar de trabajo") && b.hiring.startsWith("No decido")) { sc += 0.05; why.push(["Influences hiring", "a"]); }
  if (a.goals.includes("Preparar entrevistas con alguien de dentro") && b.help.includes("Preparar entrevistas")) { sc += 0.12; why.push(["Offers interview prep", "t"]); }
  if (a.goals.includes("Conseguir clientes") && (givesWork(b) || hires(b))) { sc += 0.12; why.push(["Gives work or commissions", "a"]); }
  if (a.goals.includes("Encontrar mentor/a") && SENIOR.has(b.sen) && text >= 0.25) { sc += 0.08; why.push(["Senior, open to mentoring", "t"]); }
  if (a.goals.includes("Aprender de gente de mi sector") && b.area === a.area) { sc += 0.06; why.push(["Same sector", "v"]); }
  if (b.city === a.city) { sc += a.goals.includes("Conocer gente en mi ciudad") ? 0.12 : 0.04; why.push([`Also in ${b.city}`, "v"]); }
  if (b.help.includes("Presentar a gente de mi red")) sc += 0.03;
  let via = null;
  if (withGraph) {
    const R = bestFrom(i);
    if (R.hops[j] === 1) { sc += 0.04; why.push(["You already know each other — reconnect", "r"]); }
    else if (R.hops[j] === 2) { sc += 0.1; via = R.prev[j]; why.push([`Friend of a friend: via ${first(P[via])}`, "r"]); }
  }
  return { sc: Math.min(sc, 0.99), why, via };
}
function decMap() { if (!decisions.has(ME)) decisions.set(ME, new Map()); return decisions.get(ME); }
let STACK = [];
function buildStack() {
  const dm = decMap();
  STACK = P.map((_, j) => j).filter((j) => j !== ME && !dm.has(j))
    .map((j) => ({ j, ...matchScore(ME, j) })).sort((x, y) => y.sc - x.sc).slice(0, 25);
  renderCard();
}
function renderCard(anim) {
  const box = $("#card-stack"), c = STACK[0];
  if (!c) { box.innerHTML = `<div class="card"><h3>That's everyone worth meeting for now.</h3><p class="muted">Fewer, better matches is the point.</p></div>`; return; }
  const b = P[c.j];
  box.innerHTML = `<div class="card ${anim || ""}">
    <div class="score"><b>${Math.round(c.sc * 100)}</b><span>match</span></div>
    <div class="avatar">${esc(initials(b.name))}</div>
    <h3>${esc(b.name)}</h3>
    <div class="muted small">${esc(b.role)} · ${esc(b.sen)} · ${esc(b.city)} · ${esc(b.cur.map(coName).join(", ") || b.org)}</div>
    <div class="chips" style="margin:.6rem 0">${c.why.map(([t, k]) => `<span class="chip ${k}">${esc(t)}</span>`).join("")}</div>
    <div class="small"><b>Can help with:</b> ${esc(short(b.mentor, 160))}</div>
    <div class="small" style="margin-top:.3rem"><b>Offers:</b> ${esc(b.help.map(tr).join(" · "))}</div>
    ${b.answers ? `<div class="quote">What makes ${esc(first(b))} reply: “${esc(short(b.answers, 160))}”</div>` : ""}
  </div>`;
  if (anim) requestAnimationFrame(() => requestAnimationFrame(() => box.firstElementChild.classList.remove(anim)));
}
function acceptance(j, i, sc) {
  const rev = matchScore(j, i, false).sc;
  if (rev >= 0.3) return [true, `${first(P[j])} is looking for someone like you too (${Math.round(rev * 100)}% the other way).`];
  if (sc >= 0.4 && ["Ninguno", "1-5", "6-20"].includes(P[j].inbox)) return [true, `${first(P[j])} offered to help in this area and isn't flooded with messages (${P[j].inbox}/month).`];
  return [false, `Pending — ${first(P[j])} gets ${P[j].inbox} messages a month. They'll see your request with the reason, not a cold pitch.`];
}
function decide(kind) {
  const c = STACK.shift();
  if (!c) return;
  const dm = decMap();
  if (kind === "pass") dm.set(c.j, { s: "pass" });
  else {
    const [ok, why] = acceptance(c.j, ME, c.sc);
    dm.set(c.j, { s: ok ? "match" : "pending", why, c });
    if (ok) toast("It's a real connection ✨");
  }
  renderCard(kind === "pass" ? "out-l" : "out-r");
  renderMatches();
}
function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 950); }
function renderMatches() {
  const dm = decMap(), rows = [...dm.entries()].filter(([, v]) => v.s !== "pass");
  const box = $("#matches");
  if (!rows.length) { box.innerHTML = `<p class="muted">No matches yet. Say “Want to meet” to someone on the left.</p>`; return; }
  box.innerHTML = rows.map(([j, v]) => `<div class="matchrow"><div><b>${esc(P[j].name)}</b> <span class="badge ${v.s === "match" ? "ok" : "wait"}">${v.s === "match" ? "matched" : "pending"}</span>
      <div class="small muted">${esc(P[j].role)} · ${esc(P[j].city)}</div><div class="small">${esc(v.why)}</div></div>
      ${v.s === "match" ? `<button data-j="${j}" class="write-first">First message</button>` : ""}</div>`).join("");
  $$(".write-first").forEach((b) => (b.onclick = () => {
    const j = +b.dataset.j, v = dm.get(j), me = P[ME], t = P[j];
    const ctx = `Why they matched: ${v.c.why.map((w) => w[0]).join("; ")}. ${v.why}`;
    writer({ title: `First message to ${t.name}`, sub: ctx, kind: "first", from: personLine(me), to: personLine(t), context: ctx, lang: me.lang,
      fallback: () => `Hola ${first(t)}, gracias por aceptar. ${v.c.why[0] ? "Te escribo porque " + v.c.why[0][0].toLowerCase().replace("— on your list", "y es una empresa que me interesa mucho") + "." : ""} Estoy intentando ${goalPhrase(me)} y tu experiencia (${short(t.mentor, 80).toLowerCase()}) me vendría genial. ¿Te viene bien una llamada de 20 minutos la semana que viene?`,
      fallbackEn: () => `Hi ${first(t)}, thanks for saying yes. I'm trying to ${goalPhraseEn(me)} and your experience (${short(t.mentor, 80).toLowerCase()}) would help me a lot. Would a 20-minute call next week work for you?` });
  }));
}

/* ---------------- 3. EVENTS ---------------- */
const RECRUITER = /recruit|selecci|talent|rrhh|recursos humanos|headhunt/i;
const isHost = (p) => hires(p) || givesWork(p) || RECRUITER.test(p.role) || (p.hiring.startsWith("No decido") && SENIOR.has(p.sen));
const isEarly = (p) => p.sen === "Junior" || p.age === "18-24" || ["Estudiando", "Buscando empleo"].includes(p.sit)
  || ((p.goals.includes("Cambiar de trabajo") || p.goals.includes("Cambiar de sector")) && p.sen === "Intermedio");
// Past event circles from the data: sector + city, years the ties started, who is in it.
function splitCircle(c) { const i = c.lastIndexOf(" en "); return i > 0 ? [c.slice(0, i), c.slice(i + 4)] : [c, ""]; }
// "Your events": a simple story. 1) who you met at which event, 2) the event to go to next and who to meet there.
function eventLabel(c) { const [sector, city] = splitCircle(c); return `${tr(sector)} events · ${trCity(city)}`; }
let NEXT_PICK = null; // { me, c } when the person picks another event from the list
function nextCircle(usePick = true) {
  const me = P[ME], all = D.circles || {}, mine = me.ev || [];
  if (usePick && NEXT_PICK && NEXT_PICK.me === ME && all[NEXT_PICK.c]) return { c: NEXT_PICK.c, why: "You picked this one.", picked: true };
  const recent = (c) => (all[c] && all[c].to) || 0;
  if (mine.length) return { c: mine.slice().sort((a, b) => recent(b) - recent(a))[0], why: "You met people here before, so it is the warmest room to walk into." };
  const own = `${me.area} en ${me.city}`;
  if (all[own]) return { c: own, why: "Your sector, in your city. You haven't been yet." };
  const size = (c) => (CIRCLES[c] || []).length;
  const inCity = Object.keys(all).filter((c) => splitCircle(c)[1] === me.city).sort((a, b) => size(b) - size(a));
  if (inCity.length) return { c: inCity[0], why: "The biggest event circle in your city." };
  const inSector = Object.keys(all).filter((c) => splitCircle(c)[0] === me.area).sort((a, b) => size(b) - size(a));
  if (inSector.length) return { c: inSector[0], why: "The biggest event circle in your sector." };
  return null;
}
function renderPastEvents() {
  const all = D.circles || {};
  // 1. who you met where, newest first
  const met = [];
  Object.keys(all).forEach((c) => (all[c].met || []).forEach(([a, b, y]) => { if (a === ME || b === ME) met.push({ c, k: a === ME ? b : a, y }); }));
  met.sort((x, y) => y.y - x.y);
  const nx = nextCircle(), baseNx = nextCircle(false);
  const sample = addSampleMeetings(met, baseNx);
  if (nx && !nx.picked && sample.added && met.some((m) => m.c === nx.c)) nx.why = "You met people here before, so it is the warmest room to walk into.";
  // a person you met: name opens the path, "I'm going" drafts a heads-up that you are going to the next event
  const row = (m) => `<div class="evs-row"><span class="evs-y">${m.y || ""}</span><button class="evs-who evs-name" data-k="${m.k}"><b>${esc(P[m.k].name)}</b><span class="small muted">${esc(short(P[m.k].role, 60))}${m.s ? ` <span class="chip s">sample</span>` : ""}</span></button>${nx ? `<button class="ghost evs-inv" data-k="${m.k}" data-c="${escRaw(m.c)}" data-y="${m.y}">I'm going</button>` : ""}</div>`;
  // last event: the newest edition you went to, who you met there, and who else connected there that year
  let lastHtml = `<p class="muted small">No events yet in the data. Your first one is on the right.</p>`;
  if (met.length) {
    const L = met[0], mineThere = met.filter((m) => m.c === L.c && m.y === L.y);
    const others = new Set();
    if (L.s) sample.also.forEach((k) => others.add(k));
    else (all[L.c].met || []).forEach(([a, b, y]) => { if (y === L.y && a !== ME && b !== ME) { others.add(a); others.add(b); } });
    lastHtml = `<div class="evs-next"><div class="evs-title">${escRaw(eventLabel(L.c))}</div><div class="small muted">${L.y}</div></div>
      <div class="small muted">You met:</div><div class="evs-list">${mineThere.map(row).join("")}</div>
      ${others.size ? `<div class="small muted">Also there that year:</div><div class="evs-also">${[...others].map((k) => `<button class="link evs-row-k" data-k="${k}">${esc(P[k].name)}</button>`).join(", ")}</div>` : ""}`;
  }
  // where you met people: grouped by event, newest first
  const byEv = [];
  met.forEach((m) => { let g = byEv.find((x) => x.c === m.c); if (!g) byEv.push((g = { c: m.c, items: [] })); g.items.push(m); });
  const metHtml = met.length
    ? byEv.map((g) => `<div class="evs-group"><div class="evs-at">${escRaw(eventLabel(g.c))}</div><div class="evs-list">${g.items.map(row).join("")}</div></div>`).join("")
    : `<p class="muted small">You haven't met anyone at an event yet in the data.</p>`;
  // 2. the next event and the 3 people to meet there
  let nextHtml = `<p class="muted small">No event circles in the data yet.</p>`, city = "", picks = [];
  if (nx) {
    city = splitCircle(nx.c)[1];
    const seen = new Set([ME, ...met.map((m) => m.k)]);
    const pool = (CIRCLES[nx.c] || []).filter((k) => !seen.has(k) && !knows(ME, k));
    pool.forEach((k) => seen.add(k));
    if (pool.length < 3) P.forEach((p, k) => { if (!seen.has(k) && p.city === city && !knows(ME, k)) pool.push(k); });
    picks = pool.map((k) => ({ k, ...matchScore(ME, k) })).sort((x, y) => y.sc - x.sc).slice(0, 3);
    nextHtml = `<div class="evs-next"><div class="evs-title">${escRaw(eventLabel(nx.c))}</div><div class="small muted">${esc(nx.why)}</div></div>
      <div class="small muted">Three people to meet there:</div>
      <div class="evs-list">${picks.map((x) => { const p = P[x.k], w = evReason(x.why); return `<div class="evs-pick"><span class="av s">${esc(initials(p.name))}</span><span class="evs-who"><b>${esc(p.name)}</b><span class="small muted">${esc(short(p.role, 60))} · ${esc(p.cur.map(coName).join(", ") || p.org)}</span>${w ? `<span class="chips"><span class="chip ${w[1]}">${esc(w[0])}</span></span>` : ""}</span><span class="evs-btns"><button class="ghost evs-hi" data-k="${x.k}">Say hi</button><button class="ghost evs-go" data-k="${x.k}" title="A friend you know introduces you">Get introduced</button></span></div>`; }).join("")}</div>
      <div class="small muted">Say hi now so they expect you, or ask a friend for a warm intro.</div>
      ${otherEventsHtml(nx.c)}`;
  }
  $("#past-ev").innerHTML = `<div class="evs"><div class="evs-col"><h3>Your last event</h3>${lastHtml}</div><div class="evs-col"><h3>Where you met people</h3>${metHtml}</div><div class="evs-col"><h3>Your next event</h3>${nextHtml}</div></div>${sample.added ? `<p class="small muted evs-note">Rows tagged <span class="chip s">sample</span> are demo data added to fill the story. Everything else comes from the Nova data.</p>` : ""}`;
  const go = (k) => { showTab("reach"); findPathToPerson(k); };
  $$("#past-ev .evs-name, #past-ev .evs-go, #past-ev .evs-row-k").forEach((b) => (b.onclick = () => go(+b.dataset.k)));
  $$("#past-ev .evs-inv").forEach((b) => (b.onclick = () => inviteToNext(+b.dataset.k, b.dataset.c, +b.dataset.y, nx.c)));
  $$("#past-ev .evs-hi").forEach((b) => (b.onclick = () => helloBeforeEvent(+b.dataset.k, nx.c, picks.find((x) => x.k === +b.dataset.k))));
  $$("#past-ev .evs-other").forEach((b) => (b.onclick = () => { NEXT_PICK = { me: ME, c: b.dataset.c }; renderPastEvents(); }));
}
// The reason shown next to someone to meet at an event: something that matters in the room
// (hiring, a company on your list, sector, city), not interview prep or mentoring.
const EV_SKIP = new Set(["Offers interview prep", "Senior, open to mentoring", "Profile fits what you described"]);
function evReason(why) {
  const ok = why.filter((r) => r[1] !== "e" && !EV_SKIP.has(r[0]));
  return ok.find((r) => r[1] === "a") || ok[0] || null;
}
// Other real event circles in the same sector, so you can switch your next event.
function otherEventsHtml(cur) {
  const all = D.circles || {}, [sector] = splitCircle(cur);
  const list = Object.keys(all).filter((c) => c !== cur && splitCircle(c)[0] === sector).sort((a, b) => all[b].ties - all[a].ties);
  if (!list.length) return "";
  return `<div class="small muted evs-oh">Other ${escRaw(tr(sector).toLowerCase())} events:</div><div class="evs-list">${list.map((c) => {
    const x = all[c], kn = (CIRCLES[c] || []).filter((k) => k !== ME && knows(ME, k)).length;
    const when = x.from === x.to ? `${x.from}` : `${x.from}–${x.to}`;
    return `<button class="evs-other" data-c="${escRaw(c)}"><b>${escRaw(trCity(splitCircle(c)[1]))}</b><span class="small muted">${x.ties} connections made · ${when}${kn ? ` · you know ${kn}` : ""}</span></button>`;
  }).join("")}</div>`;
}
// Demo fill: when the data has few event meetings for this person, add clearly tagged sample ones
// (a recent edition of the next event with 3 people, and an older event with 2), so every column tells the story.
const SAMPLE_LAST = 2026, SAMPLE_OLD = 2024;
function addSampleMeetings(met, nx) {
  const out = { added: 0, also: [] };
  if (!nx) return out;
  const all = D.circles || {}, A = nx.c, [sector, city] = splitCircle(A);
  const used = new Set([ME, ...met.map((m) => m.k)]);
  const free = (k) => !used.has(k) && !knows(ME, k);
  const fit = (ks) => ks.filter(free).map((k) => ({ k, s: matchScore(ME, k, false).sc })).sort((x, y) => y.s - x.s).map((x) => x.k);
  const inA = fit(CIRCLES[A] || []), inCity = [...fit(P.map((_, k) => k).filter((k) => P[k].city === city && P[k].area === sector)), ...fit(P.map((_, k) => k).filter((k) => P[k].city === city && P[k].area !== sector))];
  const take = (n, ...lists) => { const r = []; for (const l of lists) for (const k of l) if (r.length < n && !used.has(k)) { r.push(k); used.add(k); } return r; };
  if (!met.length || met[0].y < SAMPLE_LAST) {
    take(3, inCity.filter((k) => !inA.includes(k)), inA).forEach((k) => { met.push({ c: A, k, y: SAMPLE_LAST, s: true }); out.added++; });
    out.also = take(3, inA, inCity);
  }
  if (new Set(met.map((m) => m.c + m.y)).size < 2) {
    const size = (c) => (CIRCLES[c] || []).length;
    const B = Object.keys(all).filter((c) => c !== A && (splitCircle(c)[1] === city || splitCircle(c)[0] === sector)).sort((x, y) => size(y) - size(x))[0] || A;
    take(2, fit(CIRCLES[B] || []), inCity).forEach((k) => { met.push({ c: B, k, y: SAMPLE_OLD, s: true }); out.added++; });
  }
  met.sort((x, y) => y.y - x.y);
  return out;
}
// Messages around events: keep in touch with people you met, and say hi before the next one.
function inviteToNext(k, pastC, year, nextC) {
  const a = P[ME], t = P[k], [ps, pc] = splitCircle(pastC), [ns, nc] = splitCircle(nextC), same = pastC === nextC;
  const ctx = `They met at ${ps} events in ${pc} in ${year}. The sender is going to the next ${ns} event in ${nc} (it is not the sender's event, they are just attending) and lets the recipient know, asking if they will be there too so they can catch up.`;
  writer({ title: `Tell ${t.name} you're going`, sub: `You met at ${tr(ps)} events · ${trCity(pc)} (${year}). Next: ${eventLabel(nextC)}.`, kind: "invite",
    from: personLine(a), to: personLine(t), context: ctx, lang: a.lang,
    fallback: () => `Hola ${first(t)}, soy ${first(a)}. Nos conocimos en ${year} en un evento de ${ps.toLowerCase()} en ${pc}. Te cuento que ${same ? "voy a la próxima edición" : `voy al próximo evento de ${ns.toLowerCase()} en ${nc}`}. ¿Vas tú también? Me encantaría ponernos al día allí.`,
    fallbackEn: () => `Hi ${first(t)}, it's ${first(a)}. We met in ${year} at a ${tr(ps).toLowerCase()} event in ${trCity(pc)}. Just a heads-up: ${same ? "I'm going to the next one" : `I'm going to the next ${tr(ns).toLowerCase()} event in ${trCity(nc)}`}. Are you going too? Would be great to catch up there.` });
}
function helloBeforeEvent(k, nextC, m) {
  const a = P[ME], t = P[k], [ns, nc] = splitCircle(nextC), why = m ? m.why.map((w) => w[0]).join("; ") : "";
  const co = t.cur.length ? coName(t.cur[0]) : "";
  const ctx = `Both go to ${ns} events in ${nc}. The sender is going to the next one, likes meeting like-minded people, and offers to connect before the event or on the day. Why they fit: ${why}.`;
  writer({ title: `Say hi to ${t.name} before the event`, sub: `${eventLabel(nextC)} · ${why}`, kind: "prevent",
    from: personLine(a), to: personLine(t), context: ctx, lang: a.lang,
    fallback: () => `¡Hola ${first(t)}! Soy ${first(a)}, ${a.role} en ${a.city}. Voy al próximo evento de ${ns.toLowerCase()} en ${nc} y me encanta conocer a gente con intereses parecidos. Me gustaría saber más de tu trabajo${co ? ` en ${co}` : ""}. Si te apetece, podemos hablar antes del evento o vernos allí el mismo día, como te venga mejor. ¿Has ido a eventos parecidos antes? ¡Nos vemos allí!\n${first(a)}`,
    fallbackEn: () => `Hi ${first(t)}! I'm ${first(a)}, ${tr(a.role)} in ${trCity(a.city)}. I'm going to the next ${tr(ns).toLowerCase()} event in ${trCity(nc)} and I always enjoy meeting like-minded people there. I'd love to hear more about your work${co ? ` at ${co}` : ""}. Happy to connect before the event, or we can meet on the day, whatever suits you. Have you been to similar events before? Hope to see you there!\n${first(a)}` });
}
function setupEventCities() {
  const cnt = {};
  P.forEach((p) => { const c = (cnt[p.city] = cnt[p.city] || { h: 0, g: 0 }); if (isHost(p)) c.h++; else if (isEarly(p)) c.g++; });
  const cities = Object.entries(cnt).filter(([, c]) => c.h >= 2 && c.g >= 3).sort((a, b) => b[1].h + b[1].g - a[1].h - a[1].g);
  $("#ev-city").innerHTML = cities.map(([c, v]) => `<option value="${escRaw(c)}">${esc(c)} · ${v.h} hosts · ${v.g} early-career</option>`).join("")
    + `<option value="*">All Spain (online edition)</option>`;
}
let EVENT = null;
function generateEvent() {
  const city = $("#ev-city").value, size = +$("#ev-size").value;
  const inCity = (p) => city === "*" || p.city === city;
  const hostPool = P.map((_, i) => i).filter((i) => isHost(P[i]) && inCity(P[i]));
  const guestPool = P.map((_, i) => i).filter((i) => !isHost(P[i]) && isEarly(P[i]) && inCity(P[i]));
  const S = (g, h) => matchScore(g, h, false).sc;
  const guests = guestPool.map((g) => ({ g, best: Math.max(0, ...hostPool.map((h) => S(g, h))) })).sort((a, b) => b.best - a.best).slice(0, size).map((x) => x.g);
  const nH = Math.max(2, Math.min(hostPool.length, Math.ceil(guests.length / 2.5)));
  const hosts = hostPool.map((h) => ({ h, d: guests.map((g) => S(g, h)).sort((a, b) => b - a).slice(0, 4).reduce((s, x) => s + x, 0) }))
    .sort((a, b) => b.d - a.d).slice(0, nH).map((x) => x.h);
  const cap = Math.ceil((2 * guests.length) / Math.max(hosts.length, 1)) + 1, load = new Map(hosts.map((h) => [h, 0]));
  const plan = new Map();
  // greedy: highest-value guest–host pairs first, 2 hosts per guest, capacity per host
  const pairs = [];
  guests.forEach((g) => hosts.forEach((h) => pairs.push([S(g, h), g, h])));
  pairs.sort((a, b) => b[0] - a[0]);
  guests.forEach((g) => plan.set(g, []));
  for (const [s, g, h] of pairs) {
    if (plan.get(g).length >= 2 || load.get(h) >= cap) continue;
    plan.get(g).push({ k: h, s, type: "host" }); load.set(h, load.get(h) + 1);
  }
  // one peer per guest: best mutual fit among other guests
  guests.forEach((g) => {
    let best = null;
    guests.forEach((o) => { if (o === g) return; const s = (S(g, o) + S(o, g)) / 2; if (!best || s > best.s) best = { k: o, s, type: "peer" }; });
    if (best) plan.get(g).push(best);
  });
  EVENT = { city, guests, hosts, plan };
  renderEvent(guests[0], "guest");
}
function renderEvent(selK, selType) {
  const { city, guests, hosts, plan } = EVENT;
  if (!guests.length) { $("#ev-out").innerHTML = `<div class="panel">Not enough early-career people in ${esc(city)} in the data.</div>`; return; }
  const avg = guests.reduce((s, g) => s + plan.get(g).filter((x) => x.type === "host").reduce((a, x) => a + x.s, 0) / 2, 0) / guests.length;
  const onList = guests.filter((g) => plan.get(g).some((x) => x.type === "host" && P[x.k].cur.some((c) => P[g].targets.includes(c)))).length;
  const warm = guests.filter((g) => plan.get(g).some((x) => isFinite(bestFrom(g).cost[x.k]) && bestFrom(g).hops[x.k] <= 2)).length;
  const cityName = city === "*" ? "Online" : city;
  const item = (k, type, sub) => `<button class="pitem ${k === selK ? "sel" : ""}" data-k="${k}" data-t="${type}"><div class="n">${esc(P[k].name)}</div><div class="s">${esc(sub)}</div></button>`;
  let agenda = "";
  if (selType === "guest") {
    const g = P[selK];
    agenda = `<h3>${esc(g.name)}'s night</h3><div class="muted small">${esc(g.role)} · wants: ${esc(g.goals.map(tr).join(", "))}</div>
      ${plan.get(selK).map((x, n) => { const p = P[x.k], m = matchScore(selK, x.k); return `<div class="intro"><b>${n + 1}. ${esc(p.name)}</b> <span class="muted small">${x.type === "peer" ? "peer — same boat" : esc(p.role)} · ${esc(p.cur.map(coName).join(", ") || p.org)}</span>
        <div class="chips">${m.why.slice(0, 3).map(([t, k]) => `<span class="chip ${k}">${esc(t)}</span>`).join("")}</div>
        <div class="q">${esc(openingQ(g, p, x.type))}</div></div>`; }).join("")}
      <button class="primary" id="ev-write">Write my night plan</button>`;
  } else {
    const h = P[selK], mine = guests.filter((g) => plan.get(g).some((x) => x.k === selK));
    agenda = `<h3>${esc(h.name)} — host view</h3><div class="muted small">${esc(h.role)} · ${esc(h.cur.map(coName).join(", ") || h.org)} · hiring: ${esc(h.hiring)}</div>
      <p class="small">${mine.length} people will come to talk to you tonight, each with a reason:</p>
      ${mine.map((g) => `<div class="intro"><b>${esc(P[g].name)}</b> <span class="muted small">${esc(P[g].role)}</span><div class="small">${esc(short(P[g].seeks, 140))}</div></div>`).join("") || "<p class=muted>No one assigned.</p>"}`;
  }
  $("#ev-out").innerHTML = `<div class="panel"><div class="ev-head"><div><h2>Real Connections Night · ${esc(cityName)}</h2>
      <div class="muted small">Example date: Thu 17 Dec · 18:30 · ${guests.length} guests · ${hosts.length} hosts · 3 introductions each</div></div>
      <div class="stats" style="margin:0;min-width:420px"><div class="stat"><b>${Math.round(avg * 100)}</b><span>avg host-match score</span></div>
      <div class="stat"><b>${onList}/${guests.length}</b><span>meet someone from a company on their list</span></div>
      <div class="stat"><b>${warm}/${guests.length}</b><span>already 1–2 steps from a host</span></div></div></div></div>
    <div class="ev-cols"><div class="panel"><h3>Hosts — hire or give work</h3><div class="plist">${hosts.map((h) => item(h, "host", `${P[h].role} · ${P[h].cur.map(coName).join(", ") || P[h].org}`)).join("")}</div></div>
      <div class="panel"><h3>Guests — early career</h3><div class="plist">${guests.map((g) => item(g, "guest", `${P[g].role} · ${P[g].sen}`)).join("")}</div></div>
      <div class="panel">${agenda}</div></div>`;
  $$("#ev-out .pitem").forEach((b) => (b.onclick = () => renderEvent(+b.dataset.k, b.dataset.t)));
  const w = $("#ev-write");
  if (w) w.onclick = () => {
    const g = P[selK], items = plan.get(selK).map((x) => P[x.k]);
    const ctx = items.map((p, n) => `${n + 1}. ${personLine(p)} Suggested opener: ${openingQ(g, p, plan.get(selK)[n].type)}`).join("\n");
    writer({ title: `${g.name}'s plan for tonight`, sub: `Event: Real Connections Night · ${cityName}`, kind: "agenda", from: personLine(g), context: ctx, lang: g.lang,
      fallback: () => `Esta noche, tres conversaciones:\n\n` + items.map((p, n) => `${n + 1}. ${p.name} (${p.role}). ${openingQ(g, p, plan.get(selK)[n].type)}`).join("\n") + `\n\nObjetivo: salir con un siguiente paso concreto con al menos una de las tres.` });
  };
}
function openingQ(g, p, type) {
  const tc = p.cur.find((c) => g.targets.includes(c));
  if (type === "peer") return `Ask: “What has worked for you so far?” — you both want: ${g.goals.filter((x) => p.goals.includes(x)).join(", ") || "a next step"}.`;
  if (tc) return `Ask how they got into ${coName(tc)} and what the interviews are really like.`;
  if (hires(p)) return `Ask what they look for in a first hire${p.cur[0] ? " at " + coName(p.cur[0]) : ""} — and what a strong junior does in month one.`;
  return `Ask about: “${short(p.mentor, 90)}”`;
}

/* ---------------- 4. LOCAL ---------------- */
const isLocalBiz = (p) => ["Autónomo/freelance", "Pequeña empresa o startup (<50)"].includes(p.org) || ["Autónomo/a o freelance", "Fundador/a o socio/a"].includes(p.sit);
function setupLocalSelect() {
  const pool = P.map((_, i) => i).filter((i) => isLocalBiz(P[i])).sort((a, b) => P[a].city.localeCompare(P[b].city) || P[a].name.localeCompare(P[b].name));
  $("#loc-who").innerHTML = pool.map((i) => `<option value="${i}">${esc(P[i].city)} — ${esc(P[i].name)} · ${esc(P[i].role)}</option>`).join("");
  const start = isLocalBiz(P[ME]) ? ME : pool.find((i) => P[i].goals.includes("Conseguir clientes") && P[i].city === "Madrid") ?? pool[0];
  $("#loc-who").value = start;
  renderLocal(start);
}
function partnerScore(s, j) {
  const a = P[s], b = P[j], why = [];
  if (b.sector === a.sector) return { sc: 0, why };
  let sc = ((D.sim[s][j] + D.sim[j][s]) / 36) * 0.5;
  if (b.city === a.city) { sc += 0.3; why.push([`Also in ${b.city}`, "v"]); }
  if (b.area === a.area) { sc += 0.12; why.push([`Adjacent: ${b.sector}`, "t"]); }
  const want = (p) => p.goals.includes("Conseguir clientes") || p.goals.includes("Encontrar proveedores o partners");
  if (want(a) && want(b)) { sc += 0.15; why.push(["Also looking for clients / partners", "a"]); }
  if (givesWork(b)) { sc += 0.12; why.push(["Gives work or commissions", "a"]); }
  const e = ADJ[s].find((x) => x.j === j && x.k === "d");
  if (e) { sc += e.lab === "Cliente o proveedor" ? 0.2 : 0.08; why.push([e.lab === "Cliente o proveedor" ? "Already client / supplier" : "You already know each other", "r"]); }
  if (isLocalBiz(b)) sc += 0.05;
  return { sc: Math.min(sc, 0.99), why };
}
function renderLocal(s) {
  const a = P[s];
  const partners = P.map((_, j) => j).filter((j) => j !== s).map((j) => ({ j, ...partnerScore(s, j) })).filter((x) => x.sc > 0.2)
    .sort((x, y) => y.sc - x.sc).slice(0, 6);
  const clients = ADJ[s].filter((e) => e.lab === "Cliente o proveedor").map((e) => e.j);
  const local = P.filter((p) => p.city === a.city && isLocalBiz(p));
  // circle
  let h = `<circle r="200" fill="none" stroke="#2a3058" stroke-dasharray="2 6"/>`;
  partners.forEach((x, i) => {
    const ang = (i / partners.length) * 2 * Math.PI - Math.PI / 2, X = 200 * Math.cos(ang), Y = 200 * Math.sin(ang);
    h += `<line x1="0" y1="0" x2="${X}" y2="${Y}" stroke="var(--teal)" stroke-width="${1 + x.sc * 8}" stroke-opacity=".7"/>`;
  });
  partners.forEach((x, i) => {
    const ang = (i / partners.length) * 2 * Math.PI - Math.PI / 2, X = 200 * Math.cos(ang), Y = 200 * Math.sin(ang), p = P[x.j];
    h += `<circle cx="${X}" cy="${Y}" r="26" fill="#1d2240" stroke="var(--teal)" stroke-width="2"/><text x="${X}" y="${Y + 4}" text-anchor="middle" style="font-weight:700">${esc(initials(p.name))}</text>
      <text x="${X}" y="${Y + 44}" text-anchor="middle">${esc(first(p))}</text><text x="${X}" y="${Y + 59}" text-anchor="middle" style="fill:#9aa0c3;font-size:11px">${esc(short(p.sector, 26))}</text>`;
  });
  h += `<circle r="38" fill="var(--violet)"/><text y="-2" text-anchor="middle" style="font-weight:700;font-size:15px">${esc(initials(a.name))}</text><text y="15" text-anchor="middle" style="font-size:10px">${esc(short(a.sector, 18))}</text>`;
  $("#circle").innerHTML = h;
  $("#loc-out").innerHTML = `<h2>${esc(a.name)} · ${esc(a.role)}</h2>
    <div class="muted small">${esc(a.city)} · ${esc(a.org)} · goals: ${esc(a.goals.map(tr).join(", "))}</div>
    <p class="small"><b>${local.length}</b> freelancers / small businesses in ${esc(a.city)} in the data · <b>${clients.length}</b> existing client/supplier ties.</p>
    ${partners.map((x) => { const p = P[x.j]; return `<div class="intro"><div class="panel-head"><div><b>${esc(p.name)}</b> <span class="muted small">${esc(p.role)} · ${esc(p.city)}</span></div><span class="badge ok">${Math.round(x.sc * 100)}</span></div>
      <div class="chips">${x.why.map(([t, k]) => `<span class="chip ${k}">${esc(t)}</span>`).join("")}</div>
      <div class="row"><button data-j="${x.j}" class="pact">Propose a referral pact</button></div></div>`; }).join("") || "<p class=muted>No complementary partners found.</p>"}`;
  $$(".pact").forEach((b) => (b.onclick = () => {
    const t = P[+b.dataset.j], x = partners.find((y) => y.j === +b.dataset.j);
    const ctx = `Why they fit: ${x.why.map((w) => w[0]).join("; ")}. Sender's challenge: ${short(a.chal, 200)}`;
    writer({ title: `Referral pact with ${t.name}`, sub: ctx, kind: "pact", from: personLine(a), to: personLine(t), context: ctx, lang: a.lang,
      fallback: () => `Hola ${first(t)}, soy ${first(a)}, ${a.role.toLowerCase()} en ${a.city}. A veces mis clientes necesitan a alguien de ${t.sector.toLowerCase()} y no tengo a quién recomendar con confianza, y puede que a ti te pase lo mismo conmigo. ¿Te apetece un café de 20 minutos para contarnos qué cliente buscamos cada uno y pasarnos contactos?`,
      fallbackEn: () => `Hi ${first(t)}, I'm ${first(a)}, ${tr(a.role).toLowerCase()} in ${trCity(a.city)}. Sometimes my clients need someone in ${tr(t.sector).toLowerCase()} and I have nobody I can recommend with confidence, and you may have the same problem with my field. Fancy a 20-minute coffee to tell each other what clients we're after and pass each other leads?` });
  }));
}

/* ---------------- WHY ---------------- */
function renderWhy() {
  const lowSat = P.filter((p) => p.sat <= 2).length;
  const trustYes = D.edges.filter((e) => e[7] === "Sí").length;
  let gainCo = 0, gainTargets = 0, tot = 0;
  P.forEach((p, i) => {
    const w = reachStats(i, true).cos.size, wo = reachStats(i, false).cos.size;
    gainCo += w - wo;
    p.targets.forEach((c) => { tot++; if (bestToCompany(i, c, true) && !bestToCompany(i, c, false)) gainTargets++; });
  });
  $("#why").innerHTML = `
  <h2>The problem</h2>
  <table><tr><th>Finding</th><th>Number</th><th>Source (type)</th></tr>
  <tr><td>Applications per job, 2022 → 2025 — the AI flood kills signal</td><td>116 → 244</td><td>Greenhouse, 640M applications (employer data)</td></tr>
  <tr><td>Referred / sourced candidates convert better than inbound</td><td>~5–8× per candidate</td><td>Ashby, Gem (employer data)</td></tr>
  <tr><td>Say networking matters but don't know where to begin</td><td>84% / 59%</td><td>Express–Harris Poll 2025 (survey)</td></tr>
  <tr><td>Moderately weak ties (friend-of-a-friend) produce the most job moves</td><td>peak ≈10 mutual contacts</td><td>Rajkumar et al., <i>Science</i> 2022 (causal, 20M users)</td></tr></table>
  <h2>What the Nova data shows (measured, n=200)</h2>
  <table><tr><th>Fact</th><th>Value</th></tr>
  <tr><td>Rate their own network 1–2 out of 5</td><td>${lowSat} of ${P.length}</td></tr>
  <tr><td>Declared relationships · they would ask for help</td><td>${D.meta.declared} · ${trustYes}</td></tr>
  <tr><td>Ex-colleague pairs in the work history that are <b>missing</b> from the declared network (hidden ties)</td><td>${D.meta.inferred}</td></tr>
  <tr><td>Target-company wishes (P26) that become reachable <b>only</b> thanks to hidden ties</td><td>${gainTargets} of ${tot}</td></tr>
  <tr><td>Extra companies reachable in ≤3 warm steps, summed over all 200 people</td><td>+${gainCo}</td></tr></table>
  <h2>How it works</h2>
  <p><b>Tie strength</b> (0–1, assumption, tunable): closeness (weak .25 / medium .5 / strong .8) + would ask for help (yes +.25, maybe +.1) + recency (this month +.15 … 3+ years −.05) + type (ex-colleagues/classmates +.05, online-only −.1). Hidden ex-colleague ties: same company with overlapping dates, .1–.45 by years together and time since.</p>
  <p><b>Warmest path</b> = the chain that maximises the product of tie strengths (Dijkstra on −log strength), up to 4 steps. The product reads as “how likely the chain of favours holds”.</p>
  <p><b>Match</b> = what you seek (P9, P10, P11, P17) × what they offer (role, history, P22) by text similarity, plus signals: works at a company on your list, hiring, interview prep, same city, and a bonus for friend-of-a-friend (the <i>Science</i> sweet spot). A match opens only when the other side also scores you, or offers help and isn't flooded with messages (P24).</p>
  <p><b>Events</b> = choose hosts (hiring / give work / recruiters) and early-career guests in one city, then a greedy assignment of 2 hosts + 1 peer per guest with a capacity per host.</p>
  <p><b>Local</b> = complementary (not competing) freelancers and small businesses nearby, ranked by city, adjacent sector, mutual need for clients/partners, existing client–supplier ties.</p>
  <p><b>Messages</b> are drafted by Claude Haiku from both profiles and what makes the recipient reply (P25); without an API key the page uses a template.</p>
  <h2>Honesty notes</h2>
  <p class="muted">Data is synthetic (Nova kit): numbers above describe the kit, not Spain. Weights are assumptions, not fitted. Acceptance in Match is simulated from the other person's answers.</p>`;
}

/* ---------------- message writer ---------------- */
let WRITER = null;
async function draft(kind, opts) {
  const r = await fetch("api/write", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, from: opts.from, to: opts.to, via: opts.via, context: opts.context, lang: LANG === "en" ? "en" : opts.lang }) });
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).text;
}
async function writer(opts) {
  WRITER = opts;
  $("#modal").hidden = false;
  $("#modal-title").textContent = opts.title;
  $("#modal-sub").textContent = short(opts.sub, 260);
  $("#modal-lab1").textContent = opts.label1 || "Message";
  $("#msg2").hidden = !opts.second;
  if (opts.second) $("#modal-lab2").textContent = opts.label2 || "For them to forward";
  $(".msgs").classList.toggle("two", !!opts.second);
  $("#modal-text").value = "Writing…";
  $("#modal-text2").value = opts.second ? "Writing…" : "";
  $("#modal-src").textContent = "";
  const steps = $("#modal-steps");
  steps.hidden = !opts.steps;
  if (opts.steps) steps.innerHTML = opts.steps.map((t, i) => `<li class="${i === 0 ? "cur" : ""}"><b>${i + 1}</b><span>${esc(t)}</span><small></small></li>`).join("");
  $("#modal-send").hidden = !opts.sim;
  $("#modal-send").disabled = false;
  $("#modal-send").textContent = "Send";
  $("#modal-send").onclick = () => simulate(opts);
  $("#modal-redo").onclick = () => writer(opts);
  const jobs = [draft(opts.kind, opts), opts.second ? draft(opts.second.kind, opts) : Promise.resolve("")];
  const res = await Promise.allSettled(jobs);
  if (WRITER !== opts) return;
  const ai = res[0].status === "fulfilled";
  const fb = (o) => (LANG === "en" && o.fallbackEn ? o.fallbackEn() : o.fallback());
  $("#modal-text").value = ai ? res[0].value : fb(opts);
  if (opts.second) $("#modal-text2").value = res[1].status === "fulfilled" ? res[1].value : fb(opts.second);
  $("#modal-src").textContent = ai ? "Written by Claude Haiku from both profiles — edit before sending." : "Template (AI writer not connected).";
}
function simulate(opts) {
  const li = $$("#modal-steps li"), out = opts.sim();
  $("#modal-send").disabled = true; $("#modal-send").textContent = "Sent";
  li[0].className = "ok"; li[0].querySelector("small").textContent = "sent";
  let i = 1;
  const next = () => {
    if (i > out.length) return;
    const r = out[i - 1], el = li[i];
    el.className = "cur wait"; el.querySelector("small").textContent = "waiting…";
    setTimeout(() => {
      el.className = r.ok ? "ok" : "no";
      el.querySelector("small").textContent = `${r.txt} (simulated from their survey answers: ${r.why})`;
      if (!r.ok) return;
      i++;
      if (i > out.length) { li[i].className = "ok"; li[i].querySelector("small").textContent = "Book 15 minutes this week."; toast("It's a real connection"); return; }
      next();
    }, 1300);
  };
  next();
}

/* ---------------- TWINS (career twins + give-first intro) ---------------- */
let TWIN = null, GF_MODE = "give";
const scale = (x) => Math.min(1, x / 0.4);
function renderTwins() {
  const p = P[ME], tw = (p.twins || []).filter(([j, st, tg]) => 0.5 * st + 0.5 * tg >= 0.12).slice(0, 4);
  $("#tw-me").innerHTML = `<div class="avatar">${esc(initials(p.name))}</div>
    <div><h3 style="margin:0">${esc(p.name)}, ${esc(p.age)} · ${esc(p.role)}</h3>
      <div class="small muted"><b>Education</b> ${esc(short(p.edu, 70))} · <b>City</b> ${esc(p.city)} · <b>Experience</b> ${esc(p.yrs)} years · <b>Network</b> ${p.sat}/5</div></div>
    <div class="want"><span class="k">Wants</span><b>${esc(short(p.seeks, 80))}</b></div>`;
  if (!tw.length) {
    const alt = P.map((_, i) => i).filter((i) => (P[i].twins || []).length && P[i].twins[0][1] > 0.3 && P[i].twins[0][2] > 0.2);
    $("#tw-list").innerHTML = `<p>No strong career twins for ${esc(first(p))} among the 200 people — nobody in the data started where ${esc(first(p))} is and already does what ${esc(first(p))} wants.</p>
      <p class="small muted">That is a real finding: in a bigger network (Nova's talent search) there would be. Try someone with twins in the data:</p>
      <div class="row">${alt.slice(0, 4).map((i) => `<button data-i="${i}" class="tw-alt">${esc(P[i].name)} · ${esc(short(P[i].role, 28))}</button>`).join("")}</div>`;
    $$(".tw-alt").forEach((b) => (b.onclick = () => { setMe(+b.dataset.i); showTab("twins"); }));
    $("#tw-pick").hidden = true; TWIN = null; renderGive(); return;
  }
  $("#tw-pick").hidden = false;
  if (!TWIN || TWIN.me !== ME || !tw.some(([j]) => j === TWIN.j)) TWIN = { me: ME, j: tw[0][0] };
  $("#tw-list").innerHTML = tw.map(([j, st, tg], n) => { const q = P[j];
    return `<button class="twin" data-j="${j}" aria-pressed="${j === TWIN.j}"><span class="top"><span><b>${esc(q.name)}</b>${n === 0 ? ' <span class="mono" style="color:#c9bcff">· recommended</span>' : ""}</span>
      <span class="mono" style="color:var(--teal)">${pct(scale(st))} similar start · ${pct(scale(tg))} target fit</span></span>
      <span class="route">${q.hist.map((h, i) => `${i ? '<span class="muted">→</span>' : ""}<span class="stepc ${i === q.hist.length - 1 ? "end" : ""}">${esc(short(h.r, 34))}<i>${esc((h.f || "").slice(0, 4))}</i></span>`).join("")}</span></button>`; }).join("");
  $$("#tw-list .twin").forEach((b) => (b.onclick = () => { TWIN = { me: ME, j: +b.dataset.j }; renderTwins(); }));
  const q = P[TWIN.j], why = twinWhy(ME, TWIN.j);
  $("#tw-pick").innerHTML = `<span class="k muted small">WHY CONTACT ${esc(q.name.toUpperCase())}</span><span>${why.map(esc).join(" · ")}</span><span><b>Question to ask:</b> ${esc(twinQuestion(q))}</span>`;
  renderGive();
}
function twinWhy(i, j) {
  const a = P[i], b = P[j], out = [], R = bestFrom(i);
  const w = (s) => new Set((s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]{5,}/g) || []);
  const eA = w(a.edu), eB = w(b.edu); const shared = [...eA].filter((x) => eB.has(x) && !["grado", "master", "universitario", "certificado"].includes(x));
  if (shared.length) out.push(`Similar education (${b.edu})`);
  if (b.hist[0]) out.push(`Started as ${b.hist[0].r}${b.hist[0].c ? " in " + b.hist[0].c : ""}`);
  const at = b.cur.find((c) => a.targets.includes(c)); if (at) out.push(`Now at ${coName(at)}, on your list`);
  if (hires(b)) out.push("Hiring");
  if (R.hops[j] === 1) out.push("You already know each other");
  else if (isFinite(R.cost[j])) out.push(`Reachable via ${first(P[R.prev[j]])} (chain ${pct(R.q(j))})`);
  else out.push("No connection yet — the give-first message is your way in");
  return out;
}
function twinQuestion(q) {
  const h = q.hist;
  for (let k = h.length - 1; k > 0; k--) if (h[k].r !== h[k - 1].r) return `¿Cómo pasaste de ${h[k - 1].r.toLowerCase()} a ${h[k].r.toLowerCase()}? ¿Fue una habilidad nueva o un cambio de empresa?`;
  return `¿Qué harías en mi lugar para dar el primer paso hacia ${q.role.toLowerCase()}?`;
}
/* What I can offer them, matched to one of their own goals (P10) using my P22 answers. */
function giveMatch(i, j) {
  const me = P[i], t = P[j], H = me.help;
  const rules = [
    ["Contratar talento", "Presentar a gente de mi red", `presentarte a gente de ${me.sector.toLowerCase()} que busca cambio`],
    ["Conseguir clientes", "Presentar a gente de mi red", `pasarte contactos de mi red que podrían necesitarte`],
    ["Encontrar proveedores o partners", "Presentar a gente de mi red", `presentarte a gente de ${me.sector.toLowerCase()} con la que podrías colaborar`],
    ["Ganar visibilidad", "Revisar CV, portfolio o perfil", `darte feedback sincero sobre tu perfil o portfolio`],
    ["Preparar entrevistas con alguien de dentro", "Preparar entrevistas", `hacer contigo un simulacro de entrevista`],
    ["Cambiar de sector", "Mentoría en mi campo", `contarte cómo funciona ${me.sector.toLowerCase()} desde dentro`],
    ["Aprender de gente de mi sector", "Mentoría en mi campo", `compartir lo que sé de ${short(me.mentor, 70).toLowerCase()}`],
  ];
  for (const [g, h, offer] of rules) if (t.goals.includes(g) && H.includes(h)) return { goal: g, detail: short(t.seeks || t.chal, 110), offer };
  return { goal: t.goals[0] || "—", detail: short(t.chal, 110), offer: `compartir lo que sé de ${short(me.mentor, 70).toLowerCase()}` };
}
function renderGive() {
  const has = TWIN && TWIN.me === ME;
  $("#gf-typical").setAttribute("aria-pressed", GF_MODE === "typical"); $("#gf-give").setAttribute("aria-pressed", GF_MODE === "give");
  if (!has) { $("#gf-title").textContent = "Intro"; $("#gf-goal").textContent = "—"; $("#gf-offer").textContent = "—"; $("#gf-msg").textContent = "Pick a career twin first."; $("#gf-verdict").textContent = ""; return; }
  const me = P[ME], t = P[TWIN.j], g = giveMatch(ME, TWIN.j);
  $("#gf-title").textContent = `Intro to ${t.name}`;
  $("#gf-goal").innerHTML = `<b>${esc(g.goal)}</b><br><span class="muted small">${esc(g.detail)}</span>`;
  $("#gf-offer").innerHTML = `${esc(g.offer.charAt(0).toUpperCase() + g.offer.slice(1))}<br><span class="muted small">from ${esc(first(me))}'s answers: ${esc(me.help.map(tr).join(" · "))}</span>`;
  const m = $("#gf-msg");
  if (GF_MODE === "typical") {
    m.className = "msgbox plain";
    m.textContent = `Hola ${first(t)}, soy ${me.role.toLowerCase()} y me interesa mucho lo que haces. ¿Tendrías 30 minutos para una llamada y contarme tu experiencia?`;
    $("#gf-verdict").innerHTML = `<span class="muted">Asks for time, offers nothing, no specific question. Easy to ignore.</span>`;
  } else {
    m.className = "msgbox";
    m.textContent = giveText(me, t, g);
    $("#gf-verdict").innerHTML = `<span style="color:var(--amber)">Leads with their goal, offers real help, asks one answerable question.</span>`;
  }
}
function giveText(me, t, g) {
  return `Hola ${first(t)}, he visto que uno de tus objetivos es «${g.goal.toLowerCase()}». Soy ${me.role.toLowerCase()} en ${me.city} y puedo ${g.offer}.\n\nSi te sirve, lo hago sin compromiso. Y una pregunta concreta, ya que has hecho el camino que yo quiero hacer: ${twinQuestion(t)}`;
}
function writeGive() {
  if (!TWIN || TWIN.me !== ME) return;
  const me = P[ME], t = P[TWIN.j], g = giveMatch(ME, TWIN.j);
  const ctx = `Give-first: open with what the sender can do for the recipient. Recipient's goal: ${g.goal} (${g.detail}). Sender can offer: ${g.offer}. End with this one question: ${twinQuestion(t)}. The recipient's career route: ${t.hist.map((h) => h.r).join(" → ")}.`;
  writer({ title: `Give-first intro to ${t.name}`, sub: ctx, kind: "givefirst", from: personLine(me), to: personLine(t), context: ctx, lang: me.lang, fallback: () => giveText(me, t, g) });
}
