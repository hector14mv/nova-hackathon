// Tests for the path logic in app/app.js, run with `node --test tests/*.test.mjs`.
// Builds data.json from the synthetic kit (tests/fixtures/make_kit.py), then loads app.js into a
// sandbox with stub browser globals and calls its functions directly. No real data, no browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(join(tmpdir(), "rc-"));
execFileSync("python3", [join(ROOT, "tests/fixtures/make_kit.py"), tmp]);
execFileSync("python3", [join(ROOT, "app/build_data.py"), tmp, join(tmp, "data.json")]);
const data = JSON.parse(readFileSync(join(tmp, "data.json"), "utf8"));

const store = {};
const ctx = vm.createContext({
  console, Math, Map, Set, JSON, Promise, Float64Array, Int8Array, Int16Array, Uint8Array,
  fetch: () => new Promise(() => {}),            // never resolves: init() never runs
  localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } },
  location: { hash: "", reload() {} },
  document: { querySelector: () => null, querySelectorAll: () => [] },
  performance: { now: () => 0 }, requestAnimationFrame: () => 0,
});
vm.runInContext(readFileSync(join(ROOT, "app/app.js"), "utf8"), ctx, { filename: "app.js" });
const run = (code) => vm.runInContext(code, ctx);
ctx.__data = data;
run("loadGraph(__data)");
const id = (rid) => data.people.findIndex((p) => p.id === rid);
const ids = (nodes) => Array.from(nodes, (k) => data.people[k].id);

test("graph is symmetric and keeps edge kinds", () => {
  const adj = run("ADJ");
  for (const [a, b] of data.edges) {
    assert.ok(adj[a].some((e) => e.j === b));
    assert.ok(adj[b].some((e) => e.j === a));
  }
  assert.equal(run("Object.keys(EMP).sort().join()"), "E001,E002,E003");
});

test("warmest path beats the shorter cold one", () => {
  ctx.__a = id("R001");
  const warm = run("bestToCompany(__a, 'E003', false)");
  assert.deepEqual(ids(warm.nodes), ["R001", "R002", "R003"]);
  assert.ok(Math.abs(warm.q - 0.9 * 0.95) < 1e-9, `q=${warm.q}`);
  const short = run("shortestToCompany(__a, 'E003', false)");
  assert.deepEqual(ids(short.nodes), ["R001", "R004"]);
  assert.ok(warm.q > short.q);
});

test("chain strength is the product of the tie strengths", () => {
  ctx.__a = id("R001");
  const p = run("bestToCompany(__a, 'E003', true)");
  const prod = p.edges.reduce((x, e) => x * e.s, 1);
  assert.ok(Math.abs(p.q - prod) < 1e-9);
});

test("hidden ties only count when switched on", () => {
  ctx.__a = id("R001"); ctx.__e = id("R005");
  const off = run("pathTo(bestFrom(__a, false), __e)");
  assert.ok(off.edges.every((e) => e.k !== "i"), "no hidden tie used when switched off");
  assert.deepEqual(ids(off.nodes), ["R001", "R006", "R005"]);
  const p = run("pathTo(bestFrom(__a, true), __e)");
  assert.deepEqual(ids(p.nodes), ["R001", "R005"]);
  assert.equal(p.edges[0].k, "i");
  assert.ok(p.q > off.q);
});

test("reach grows with hidden ties", () => {
  ctx.__a = id("R001");
  const off = run("reachStats(__a, false).people.length"), on = run("reachStats(__a, true).people.length");
  assert.ok(on > off, `${off} -> ${on}`);
});

test("event circles: members, shared circle and match reason", () => {
  assert.equal(run("CIRCLES['Salud en Valencia'].length"), 3);
  ctx.__a = id("R001"); ctx.__e = id("R005"); ctx.__b = id("R002");
  assert.equal(run("sharedEv(__a, __e).join()"), "Salud en Valencia");
  assert.equal(run("sharedEv(__a, __b).length"), 0);
  run("LANG = 'es'");
  const why = run("matchScore(__a, __e, false).why.map((w) => w[0]).join('|')");
  assert.match(why, /Same event circle · Salud en Valencia/);
});

test("q2 rounds half up so 0.55 x 0.90 shows as 0.50", () => {
  assert.equal(run("q2(0.55 * 0.9)"), "0.50");
  assert.equal(run("q2(0.454)"), "0.45");
});

test("tr() translates kit values only in English mode", () => {
  run("EN = { 'Enfermera de quirófano': 'Operating-room nurse', 'Salud': 'Health' }; EN_LC = { 'enfermera de quirófano': 'operating-room nurse' }");
  run("LANG = 'en'");
  assert.equal(run("tr('Enfermera de quirófano')"), "Operating-room nurse");
  assert.equal(run("tr('enfermera de quirófano')"), "operating-room nurse");
  assert.equal(run("tr('Banco X · 2.5 años juntos')"), "Banco X · 2.5 years together");
  assert.equal(run("tr('Salud en Valencia')"), "Health in Valencia");
  assert.equal(run("tr('sin traducción')"), "sin traducción");
  run("LANG = 'es'");
  assert.equal(run("tr('Enfermera de quirófano')"), "Enfermera de quirófano");
});
