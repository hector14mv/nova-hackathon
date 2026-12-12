/* Real Connections — one page, four ideas on the same network model.
   Data: data.json (built by build_data.py from the Nova kit). AI: /api/write (Claude Haiku), template fallback. */
"use strict";
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pct = (x) => Math.round(x * 100) + "%";
const first = (p) => p.name.split(" ")[0];
const initials = (n) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const short = (s, n = 90) => (s && s.length > n ? s.slice(0, n - 1).trim() + "…" : s || "");
const SVGNS = "http://www.w3.org/2000/svg";

let D, P, ADJ, EMP, ME = 0, USE_INF = true, LAST_PATH = null;
const cache = new Map();
const decisions = new Map(); // me -> Map(j -> 'pass' | 'match' | 'pending')

const coName = (id) => (D.companies[id] ? D.companies[id].n : id);
const SENIOR = new Set(["Senior", "Mánager", "Director/a", "C-level"]);
const hires = (p) => p.hiring.startsWith("Sí");
const givesWork = (p) => p.help.includes("Dar trabajo o encargos");

/* ---------------- data + graph ---------------- */
fetch("data.json").then((r) => r.json()).then(init);

function init(data) {
  D = data; P = D.people;
  ADJ = P.map(() => []);
  for (const [a, b, s, k, lab, ctx, last, trust] of D.edges) {
    const base = { s, k, lab, ctx, last, trust };
    ADJ[a].push({ ...base, j: b }); ADJ[b].push({ ...base, j: a });
  }
  EMP = {};
  P.forEach((p, i) => p.cur.forEach((c) => (EMP[c] = EMP[c] || []).push(i)));

  $("#people-list").innerHTML = P.map((p) => `<option value="${esc(p.name)} · ${esc(p.role)} · ${esc(p.city)} (${p.id})">`).join("");
  const fromHash = P.findIndex((p) => "#" + p.id === location.hash);
  const demo = P.findIndex((p) => p.id === "R054"); // Daniela P., the mockup's demo path
  setMe(fromHash >= 0 ? fromHash : demo >= 0 ? demo : pickDemoPerson());

  $("#who").addEventListener("change", (e) => {
    const m = e.target.value.match(/\((R\d+)\)/);
    if (m) setMe(P.findIndex((p) => p.id === m[1]));
  });
  $("#who-random").onclick = () => {
    const pool = P.map((p, i) => i).filter((i) => P[i].sat <= 2 && ADJ[i].length >= 2 && i !== ME);
    setMe(pool[Math.floor(Math.random() * pool.length)]);
  };
  $$(".tabs button").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  $("#use-inferred").onchange = (e) => { USE_INF = e.target.checked; LAST_PATH = null; renderReach(); };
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
  setupEventCities();
  renderWhy();
  showTab("reach");
}

function showTab(t) {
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
  ME = i; LAST_PATH = null;
  history.replaceState(null, "", "#" + P[i].id);
  const p = P[i];
  $("#who").value = `${p.name} · ${p.role} · ${p.city} (${p.id})`;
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
  renderReach(); renderTwins(); buildStack(); renderMatches();
  setupLocalSelect();
}

function personLine(p) {
  return `${p.name} — ${p.role} (${p.sen}, ${p.sector}, ${p.city}). Organisation: ${p.org}. Current company: ${p.cur.map(coName).join(", ") || "—"}. Goals: ${p.goals.join("; ")}. Looking for: ${short(p.seeks, 300)}. Can mentor on: ${short(p.mentor, 200)}. What makes them reply to strangers: ${short(p.answers, 200)}.`;
}

/* ---------------- 1. REACH ---------------- */
function renderReach() {
  const p = P[ME], sel = $("#target-co");
  const qOf = (c) => { const x = bestToCompany(ME, c); return x ? x.q : -1; };
  const tg = p.targets.filter((c, k, a) => a.indexOf(c) === k).sort((a, b) => qOf(b) - qOf(a));
  const others = Object.keys(EMP).filter((c) => !tg.includes(c) && EMP[c].some((t) => t !== ME)).sort((a, b) => coName(a).localeCompare(coName(b)));
  const inside = (c) => (EMP[c] || []).filter((t) => t !== ME).length;
  sel.innerHTML = (tg.length ? `<optgroup label="Your target companies">${tg.map((c) => `<option value="${c}" ${inside(c) ? "" : "disabled"}>${esc(coName(c))}${inside(c) ? ` · ${inside(c)} inside` : " · nobody inside yet"}</option>`).join("")}</optgroup>` : "")
    + `<optgroup label="Other companies with people inside">${others.map((c) => `<option value="${c}">${esc(coName(c))} · ${inside(c)} inside</option>`).join("")}</optgroup>`;
  const warmT = tg.find((c) => qOf(c) > 0.15);
  const firstOk = warmT || tg.find((c) => inside(c));
  if (firstOk) sel.value = firstOk;

  const direct = ADJ[ME].filter((e) => USE_INF || e.k !== "i"), dec = direct.filter((e) => e.k === "d").length;
  $("#net-sub").textContent = `${direct.length} people you know · their contacts faded`;
  const w = reachStats(ME, true), wo = reachStats(ME, false);
  const tgtReachWarm = tg.filter((c) => qOf(c) > 0.15).length;
  $("#reach-stats").innerHTML = `
    <div class="stat"><b>${direct.length}</b><span>direct contacts (${dec} declared${USE_INF ? ` + ${direct.length - dec} hidden` : ""})</span></div>
    <div class="stat"><b>${wo.people.length} <span class="muted">→</span> <span style="color:var(--teal)">${w.people.length}</span></b><span>people reachable with a warm path (chain &gt; 15%), before → after hidden ties</span></div>
    <div class="stat"><b style="color:var(--amber)">${tgtReachWarm} of ${tg.length}</b><span>target companies with a warm path (&gt; 15%)</span></div>`;
  renderYou(tg);
  renderWorth();
  if (!LAST_PATH) $("#path-out").innerHTML = `<p class="muted small">Tip: click a target company on the left, or any person in the graph.</p>`;
  renderGraph();
}
function renderYou(tg) {
  const p = P[ME];
  $("#you-panel").innerHTML = `
    <div style="display:flex;gap:.7rem;align-items:center"><div class="avatar">${esc(initials(p.name))}</div>
      <div><b style="font-size:1.1rem">${esc(p.name)}</b><div class="muted small">${esc(p.role)} · ${esc(p.city)}</div></div></div>
    <span class="k">Wants</span><div class="small">${esc(short(p.chal, 160))}</div>
    <span class="k">Looking for</span><div class="small" style="font-style:italic;color:#c9cdea">“${esc(short(p.seeks, 160))}”</div>
    <div class="chips" style="margin-top:.6rem">${p.goals.map((g) => `<span class="chip">${esc(g)}</span>`).join("")}</div>
    <span class="k">Rates their network</span><div><span class="dots" role="img" aria-label="${p.sat} out of 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= p.sat ? "on" : ""}"></i>`).join("")}</span> <b>${p.sat}/5</b></div>
    <span class="k">Target companies</span>
    ${tg.map((c) => { const path = bestToCompany(ME, c), ins = (EMP[c] || []).some((t) => t !== ME);
      const warm = path && path.q > 0.15;
      return `<button class="tchip ${warm ? "warm" : ""}" data-co="${c}" ${ins ? "" : "disabled"}><span><b>${esc(coName(c))}</b> <small>· ${esc(short(D.companies[c] ? D.companies[c].d : "", 34))}</small></span><small>${warm ? `warm path ${pct(path.q)}` : path ? `weak path ${pct(path.q)}` : ins ? "no warm path yet" : "nobody inside"}</small></button>`; }).join("") || '<p class="muted small">None listed.</p>'}`;
  $$("#you-panel .tchip").forEach((b) => (b.onclick = () => { $("#target-co").value = b.dataset.co; findPathToCompany(b.dataset.co); }));
}
function renderWorth() {
  const R = bestFrom(ME);
  const list = P.map((_, j) => j).filter((j) => j !== ME && isFinite(R.cost[j]) && R.hops[j] <= 3)
    .map((j) => ({ j, m: matchScore(ME, j), q: R.q(j) })).sort((a, b) => b.m.sc * (0.5 + b.q) - a.m.sc * (0.5 + a.q)).slice(0, 3);
  $("#worth").innerHTML = list.map(({ j, m, q }) => { const b = P[j];
    return `<button class="worth" data-j="${j}"><div class="top"><b>${esc(b.name)}</b><span class="mono" style="color:var(--teal)">chain ${pct(q)}</span></div>
      <div class="small">${esc(short(b.role, 60))} · ${esc(b.cur.map(coName).join(", ") || b.org)}</div>
      <div class="small muted">${esc(m.why.slice(0, 2).map((w) => w[0]).join(" · ") || "fits what you described")}${R.hops[j] > 1 ? ` · via ${esc(first(P[R.prev[j]]))}` : " · you know them"}</div></button>`; }).join("") || '<p class="muted small">Nobody reachable yet — see Twins or Match.</p>';
  $$("#worth .worth").forEach((b) => (b.onclick = () => findPathToPerson(+b.dataset.j)));
}
/* Fewest-hops route (what a plain "people you may know" would show), scored with the same strengths. */
function shortestTo(src, targets, inf = USE_INF) {
  const prev = new Map([[src, null]]), q = [src];
  while (q.length) {
    const u = q.shift();
    if (u !== src && targets.has(u)) {
      const nodes = [u], edges = []; let x = u;
      while (prev.get(x)) { const [par, e] = prev.get(x); edges.unshift(e); nodes.unshift(par); x = par; }
      return { nodes, edges, q: edges.reduce((a, e) => a * e.s, 1) };
    }
    for (const e of ADJ[u]) { if ((e.k === "i" && !inf) || prev.has(e.j)) continue; prev.set(e.j, [u, e]); q.push(e.j); }
  }
  return null;
}

function findPathToCompany(co) {
  if (!co) return;
  if (P[ME].cur.includes(co)) { $("#path-out").innerHTML = `<p>You already work at ${esc(coName(co))}.</p>`; return; }
  const path = bestToCompany(ME, co), alt = bestToCompany(ME, co, !USE_INF);
  showPath(path, `${coName(co)}`, alt, co);
}
function findPathToPerson(t) {
  const path = pathTo(bestFrom(ME), t), alt = pathTo(bestFrom(ME, !USE_INF), t);
  showPath(path, P[t].name, alt, P[t].cur[0]);
}
function showPath(path, label, alt, co) {
  LAST_PATH = path ? { ...path, co } : null;
  const out = $("#path-out");
  if (!path) {
    out.innerHTML = `<div class="hop"><b>No warm path to ${esc(label)} yet.</b><br><span class="muted small">Nobody you know (up to 4 steps) connects there. Try <button class="link" onclick="showTab('twins')">Twins</button> or <button class="link" onclick="showTab('match')">Match</button> to open a first door.</span></div>`;
    renderGraph(); return;
  }
  const hops = path.nodes.map((k, n) => {
    const q = P[k];
    const cls = n === 0 ? "you" : n === path.nodes.length - 1 ? "tgt" : "";
    const box = `<div class="hop ${cls}"><b>${n === 0 ? "You" : esc(q.name)}</b> <span class="muted small">${esc(short(q.role, 50))} · ${esc(q.cur.map(coName).join(", ") || q.org)}</span></div>`;
    if (n === path.nodes.length - 1) return box;
    const e = path.edges[n];
    return box + `<div class="link-info ${e.k === "i" ? "inf" : ""}">${esc(e.lab)} · ${esc(short(e.ctx, 50))}${e.last ? " · last talked " + esc(e.last.toLowerCase()) : ""}${e.trust ? " · would ask for help: " + esc(e.trust) : ""}
      <div class="bar"><i style="width:${pct(e.s)}"></i></div><span class="mono">${e.s.toFixed(2)}</span></div>`;
  }).join("");
  const tgt = path.nodes[path.nodes.length - 1];
  const targets = new Set(co ? (EMP[co] || []).filter((t) => t !== ME) : [tgt]);
  const sh = shortestTo(ME, targets);
  let cmp = "";
  if (sh && sh.nodes.join() !== path.nodes.join()) {
    cmp = sh.nodes.length === 2
      ? `You know <b>${esc(P[sh.nodes[1]].name)}</b> directly (${sh.q.toFixed(2)}), but asking via <b>${esc(first(P[path.nodes[1]]))}</b> is warmer: <b>${path.q.toFixed(2)}</b> vs ${sh.q.toFixed(2)}.`
      : `Shortest route (${sh.nodes.length - 1} steps, via ${esc(first(P[sh.nodes[1]]))}) holds only ${sh.q.toFixed(2)}; the warmest holds <b>${path.q.toFixed(2)}</b>.`;
  }
  const hasInf = path.edges.some((e) => e.k === "i");
  const altTxt = USE_INF
    ? (hasInf ? (alt ? `Without hidden ties the best chain is only <b>${pct(alt.q)}</b>.` : `<b>Without hidden ex-colleague ties there is no path at all.</b>`) : "")
    : (alt && alt.q > path.q + 0.005 ? `Turning on hidden ties gives a stronger chain: <b>${pct(alt.q)}</b>.` : "");
  const mid = path.nodes[1];
  const direct = path.nodes.length === 2;
  out.innerHTML = `<div class="chain">${hops}</div>
    <div class="quality"><span class="muted small">Chain strength · chance every link holds</span><b>${path.q.toFixed(2)}</b></div>
    ${cmp ? `<div class="compare">${cmp}</div>` : ""}
    ${altTxt ? `<p class="small">${altTxt}</p>` : ""}
    <button class="primary full" id="ask-intro">${direct ? `Message ${esc(first(P[tgt]))} directly` : `Ask ${esc(first(P[mid]))} for the intro`}</button>`;
  $("#ask-intro").onclick = () => {
    const me = P[ME], v = P[mid], t = P[tgt], e = path.edges[0];
    const ctx = `Target company: ${co ? coName(co) : "—"}. Chain: ${path.nodes.map((k) => P[k].name).join(" → ")}. How sender knows ${direct ? "recipient" : "intermediary"}: ${e.lab}, ${e.ctx}, last contact ${e.last || "years ago (ex-colleagues)"}. Sender's challenge: ${short(me.chal, 250)}. What makes the target reply to strangers: ${short(t.answers, 200)}`;
    if (direct) writer({ title: `Message to ${t.name}`, sub: ctx, kind: "first", from: personLine(me), to: personLine(t), context: ctx, lang: me.lang,
      fallback: () => `Hola ${first(t)}, ¿qué tal? Hace tiempo que no hablamos (${e.ctx}). Estoy intentando ${goalPhrase(me)} y he visto que estás en ${co ? coName(co) : t.role}. ¿Te vendría bien un café o una llamada de 15 minutos estas semanas? Me ayudaría mucho tu punto de vista.` });
    else writer({ title: `One message to ${first(v)}. One ${first(v)} can forward to ${first(t)}.`,
      sub: `Double opt-in: ${first(v)} decides whether to pass it on, ${first(t)} decides whether to meet. Nobody gets an intro they didn't agree to.`,
      steps: [[`Ask ${first(v)}`, "ready to send"], [`${first(v)} forwards`, "or says no, privately"], [`${first(t)} opts in`, "simulated in the demo"], ["Coffee or call", "15 minutes"]],
      h1: `To ${v.name}`, kind: "intro", from: personLine(me), via: personLine(v), to: personLine(t), context: ctx, lang: me.lang,
      fallback: () => `Hola ${first(v)}, ¿qué tal todo? Te escribo por algo concreto: estoy intentando ${goalPhrase(me)}. Sé que conoces a ${t.name}${co ? ", de " + coName(co) : ""}. ¿Te importaría presentarnos? Abajo te dejo un texto corto para reenviárselo tal cual. Y si no te encaja, cero problema. ¡Gracias!`,
      second: { h: `For ${first(v)} to forward to ${t.name}`, kind: "blurb",
        fallback: () => `${first(t)}, te presento a ${me.name}: ${me.role.toLowerCase()} en ${me.city}, ${me.yrs} años de experiencia. Quiere ${goalPhrase(me)}${co ? " y le interesa " + coName(co) + " porque [una línea sobre la empresa — la escribe " + first(me) + "]" : ""}. ¿15 minutos de café o llamada?` } });
  };
  renderGraph();
}
function goalPhrase(p) {
  const g = p.goals[0] || "";
  const map = { "Cambiar de trabajo": "cambiar de trabajo", "Cambiar de sector": "cambiar de sector", "Encontrar mentor/a": "encontrar a alguien que me oriente",
    "Preparar entrevistas con alguien de dentro": "preparar entrevistas con alguien de dentro", "Conseguir clientes": "conseguir nuevos clientes",
    "Aprender de gente de mi sector": "aprender de gente de mi sector", "Conocer gente en mi ciudad": "conocer a gente del sector en " + p.city };
  return map[g] || "dar un paso en mi carrera";
}

function renderGraph() {
  const svg = $("#graph"), R = bestFrom(ME), path = LAST_PATH;
  const onPath = new Set(path ? path.nodes : []);
  const tgtCo = path ? path.co : $("#target-co").value;
  const ring1 = ADJ[ME].filter((e) => USE_INF || e.k !== "i").map((e) => e.j).filter((v, k, a) => a.indexOf(v) === k);
  let ring2 = P.map((_, k) => k).filter((k) => R.hops[k] === 2 && isFinite(R.cost[k])).sort((a, b) => R.cost[a] - R.cost[b]).slice(0, 34);
  const extra = path ? path.nodes.filter((k) => k !== ME && !ring1.includes(k) && !ring2.includes(k)) : [];
  ring2 = ring2.concat(extra.filter((k) => R.hops[k] === 2));
  const ring3 = extra.filter((k) => R.hops[k] >= 3);
  const pos = new Map([[ME, [0, 0, 0]]]);
  const n1 = Math.max(ring1.length, 1);
  ring1.sort((a, b) => a - b).forEach((k, i) => { const a = (i / n1) * 2 * Math.PI - Math.PI / 2; pos.set(k, [170 * Math.cos(a), 170 * Math.sin(a), a]); });
  const placeAround = (list, radius, spreadBase) => {
    const groups = new Map();
    list.forEach((k) => { const par = R.prev[k]; (groups.get(par) || groups.set(par, []).get(par)).push(k); });
    for (const [par, kids] of groups) {
      const pa = pos.has(par) ? pos.get(par)[2] : 0, spread = Math.min(spreadBase, (2 * Math.PI) / n1 * 0.85);
      kids.forEach((k, i) => { const a = pa + (kids.length === 1 ? 0 : (i / (kids.length - 1) - 0.5) * spread); pos.set(k, [radius * Math.cos(a), radius * Math.sin(a), a]); });
    }
  };
  placeAround(ring2, 320, 0.9); placeAround(ring3, 395, 0.4);
  const shown = [...pos.keys()], shownSet = new Set(shown);

  let html = "";
  // rings
  html += `<circle r="170" fill="none" stroke="#2a3058" stroke-dasharray="2 6"/><circle r="320" fill="none" stroke="#2a3058" stroke-dasharray="2 6"/>`;
  const pathEdges = new Set();
  if (path) path.nodes.slice(1).forEach((k, i) => pathEdges.add([path.nodes[i], k].sort((x, y) => x - y).join("-")));
  const drawn = new Set();
  let top = "";
  for (const a of shown) for (const e of ADJ[a]) {
    if (!shownSet.has(e.j) || (e.k === "i" && !USE_INF)) continue;
    const key = [a, e.j].sort((x, y) => x - y).join("-");
    if (drawn.has(key)) continue;
    drawn.add(key);
    const egoish = a === ME || e.j === ME || R.prev[e.j] === a || R.prev[a] === e.j;
    if (!egoish && !pathEdges.has(key)) continue;
    const [x1, y1] = pos.get(a), [x2, y2] = pos.get(e.j);
    const isP = pathEdges.has(key);
    const col = isP ? "var(--amber)" : e.k === "i" ? "var(--teal)" : "#8790d0";
    const line = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${isP ? 5 : 1 + e.s * 6}" stroke-opacity="${isP ? 1 : 0.25 + e.s * 0.6}" ${e.k === "i" ? 'stroke-dasharray="6 5"' : ""} class="${path && !isP ? "dim" : ""}"/>`;
    if (isP) top += line; else html += line;
  }
  html += top;
  for (const k of shown) {
    const [x, y, a] = pos.get(k), p = P[k];
    const isMe = k === ME, atT = tgtCo && p.cur.includes(tgtCo);
    const r = isMe ? 18 : ring1.includes(k) ? 9 : 6;
    const fill = isMe ? "var(--violet)" : atT ? "var(--amber)" : onPath.has(k) ? "#ffffff" : "#6b74b8";
    const dim = path && !onPath.has(k) && !isMe ? "dim" : "";
    html += `<circle class="node ${dim}" data-k="${k}" cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#0d1020" stroke-width="2"/>`;
    if (isMe) html += `<text x="0" y="5" text-anchor="middle" style="font-weight:700;font-size:12px">${esc(initials(p.name))}</text>`;
    else if (ring1.includes(k) || onPath.has(k)) {
      const right = Math.cos(a) >= 0, dx = right ? r + 5 : -r - 5;
      html += `<text class="${dim}" x="${x + dx}" y="${y + 4}" text-anchor="${right ? "start" : "end"}">${esc(first(p))}</text>`;
    }
  }
  if (!ring1.length) html += `<text y="60" text-anchor="middle" fill="#9aa0c3">No contacts in the data yet — try the Match tab.</text>`;
  svg.innerHTML = html;
  svg.onmousemove = (ev) => {
    const k = ev.target.dataset && ev.target.dataset.k;
    if (k === undefined) return hideTip();
    const p = P[+k], e = ADJ[ME].find((x) => x.j === +k && (USE_INF || x.k !== "i"));
    showTip(ev, `<b>${esc(p.name)}</b><br>${esc(p.role)}<br><span class="muted">${esc(p.city)} · ${esc(p.cur.map(coName).join(", ") || p.org)}</span>${e ? `<br>${esc(e.lab)} · strength ${pct(e.s)}` : +k === ME ? "" : `<br>best chain ${pct(R.q(+k))} · ${R.hops[+k]} steps`}`);
  };
  svg.onmouseleave = hideTip;
  svg.onclick = (ev) => { const k = ev.target.dataset && ev.target.dataset.k; if (k !== undefined && +k !== ME) findPathToPerson(+k); };
}
function showTip(ev, html) { const t = $("#tip"); t.innerHTML = html; t.hidden = false; t.style.left = ev.clientX + 14 + "px"; t.style.top = ev.clientY + 14 + "px"; }
function hideTip() { $("#tip").hidden = true; }

/* ---------------- 2. MATCH ---------------- */
function matchScore(i, j, withGraph = true) {
  const a = P[i], b = P[j], why = [];
  const text = Math.min(D.sim[i][j] / 18, 1);
  let sc = 0.45 * text;
  if (text >= 0.45) why.push(["Profile fits what you described", "v"]);
  const atT = b.cur.filter((c) => a.targets.includes(c));
  if (atT.length) { sc += 0.35; why.push([`Works at ${coName(atT[0])} — on your list`, "a"]); }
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
    <div class="small" style="margin-top:.3rem"><b>Offers:</b> ${esc(b.help.join(" · "))}</div>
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
      fallback: () => `Hola ${first(t)}, gracias por aceptar. ${v.c.why[0] ? "Te escribo porque " + v.c.why[0][0].toLowerCase().replace("— on your list", "y es una empresa que me interesa mucho") + "." : ""} Estoy intentando ${goalPhrase(me)} y tu experiencia (${short(t.mentor, 80).toLowerCase()}) me vendría genial. ¿Te viene bien una llamada de 20 minutos la semana que viene?` });
  }));
}

/* ---------------- 3. EVENTS ---------------- */
const RECRUITER = /recruit|selecci|talent|rrhh|recursos humanos|headhunt/i;
const isHost = (p) => hires(p) || givesWork(p) || RECRUITER.test(p.role) || (p.hiring.startsWith("No decido") && SENIOR.has(p.sen));
const isEarly = (p) => p.sen === "Junior" || p.age === "18-24" || ["Estudiando", "Buscando empleo"].includes(p.sit)
  || ((p.goals.includes("Cambiar de trabajo") || p.goals.includes("Cambiar de sector")) && p.sen === "Intermedio");
function setupEventCities() {
  const cnt = {};
  P.forEach((p) => { const c = (cnt[p.city] = cnt[p.city] || { h: 0, g: 0 }); if (isHost(p)) c.h++; else if (isEarly(p)) c.g++; });
  const cities = Object.entries(cnt).filter(([, c]) => c.h >= 2 && c.g >= 3).sort((a, b) => b[1].h + b[1].g - a[1].h - a[1].g);
  $("#ev-city").innerHTML = cities.map(([c, v]) => `<option value="${esc(c)}">${esc(c)} · ${v.h} hosts · ${v.g} early-career</option>`).join("")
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
    agenda = `<h3>${esc(g.name)}'s night</h3><div class="muted small">${esc(g.role)} · wants: ${esc(g.goals.join(", "))}</div>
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
    <div class="muted small">${esc(a.city)} · ${esc(a.org)} · goals: ${esc(a.goals.join(", "))}</div>
    <p class="small"><b>${local.length}</b> freelancers / small businesses in ${esc(a.city)} in the data · <b>${clients.length}</b> existing client/supplier ties.</p>
    ${partners.map((x) => { const p = P[x.j]; return `<div class="intro"><div class="panel-head"><div><b>${esc(p.name)}</b> <span class="muted small">${esc(p.role)} · ${esc(p.city)}</span></div><span class="badge ok">${Math.round(x.sc * 100)}</span></div>
      <div class="chips">${x.why.map(([t, k]) => `<span class="chip ${k}">${esc(t)}</span>`).join("")}</div>
      <div class="row"><button data-j="${x.j}" class="pact">Propose a referral pact</button></div></div>`; }).join("") || "<p class=muted>No complementary partners found.</p>"}`;
  $$(".pact").forEach((b) => (b.onclick = () => {
    const t = P[+b.dataset.j], x = partners.find((y) => y.j === +b.dataset.j);
    const ctx = `Why they fit: ${x.why.map((w) => w[0]).join("; ")}. Sender's challenge: ${short(a.chal, 200)}`;
    writer({ title: `Referral pact with ${t.name}`, sub: ctx, kind: "pact", from: personLine(a), to: personLine(t), context: ctx, lang: a.lang,
      fallback: () => `Hola ${first(t)}, soy ${first(a)}, ${a.role.toLowerCase()} en ${a.city}. A veces mis clientes necesitan a alguien de ${t.sector.toLowerCase()} y no tengo a quién recomendar con confianza, y puede que a ti te pase lo mismo conmigo. ¿Te apetece un café de 20 minutos para contarnos qué cliente buscamos cada uno y pasarnos contactos?` });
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
    body: JSON.stringify({ kind, from: opts.from, to: opts.to, via: opts.via, context: opts.context, lang: opts.lang }) });
  if (!r.ok) throw new Error(r.status);
  return (await r.json()).text;
}
async function writer(opts) {
  WRITER = opts;
  $("#modal").hidden = false;
  $("#modal-title").textContent = opts.title;
  $("#modal-sub").textContent = short(opts.sub, 300);
  $("#modal-steps").hidden = !opts.steps;
  if (opts.steps) $("#modal-steps").innerHTML = '<span class="k muted small">STATUS</span>' + opts.steps.map(([a, b], n) => `<div><span class="n ${n ? "" : "on"}">${n + 1}</span><span><b>${esc(a)}</b><br><span class="muted">${esc(b)}</span></span></div>`).join("");
  $("#modal-h1").hidden = !opts.h1; $("#modal-h1").textContent = opts.h1 || "";
  $("#modal-second").hidden = !opts.second;
  if (opts.second) $("#modal-h2").textContent = opts.second.h;
  $("#modal-text").value = "Writing…"; $("#modal-text2").value = opts.second ? "Writing…" : "";
  $("#modal-src").textContent = "";
  $("#modal-redo").onclick = () => writer(opts);
  $("#modal-copy").onclick = () => { navigator.clipboard.writeText($("#modal-text").value + (opts.second ? "\n\n---\n\n" + $("#modal-text2").value : "")); $("#modal-copy").textContent = "Copied ✓"; setTimeout(() => ($("#modal-copy").textContent = "Copy"), 1200); };
  let ai = true;
  const one = draft(opts.kind, opts).catch(() => { ai = false; return opts.fallback(); });
  const two = opts.second ? draft(opts.second.kind, opts).catch(() => { ai = false; return opts.second.fallback(); }) : Promise.resolve("");
  const [t1, t2] = await Promise.all([one, two]);
  if (WRITER !== opts) return;
  $("#modal-text").value = t1; $("#modal-text2").value = t2;
  $("#modal-src").textContent = ai ? "Written by Claude Haiku from both profiles — edit before sending; nothing is sent by itself." : "Template (AI writer not connected) — edit before sending.";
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
  $("#gf-offer").innerHTML = `${esc(g.offer.charAt(0).toUpperCase() + g.offer.slice(1))}<br><span class="muted small">from ${esc(first(me))}'s answers: ${esc(me.help.join(" · "))}</span>`;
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
