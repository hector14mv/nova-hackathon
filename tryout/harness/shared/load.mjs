// Loads the parts of the browser app the harness needs (model answers, criteria, demo pool, seed roles)
// without a browser: the app files are plain scripts joined by build.mjs, so they are run here in one vm context.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const inline = s => s.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const FILES = ['engine.js', 'examples.js', 'app/1-text.js', 'app/2-data.js', 'app/2-models.js', 'app/3-crit.js', 'app/3-pool.js'];

let cached;
export function loadApp(lang = 'en') {
  if (cached) return cached;
  // Anything the scripts touch in the page is a harmless no-op here.
  const noop = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => '' : noop), apply: () => noop, construct: () => noop });
  const store = new Map();
  const ctx = vm.createContext({
    console, Math, Date, JSON, URL, Intl, TextEncoder, Uint8Array, Uint32Array, DataView, Blob, setTimeout, clearTimeout, queueMicrotask,
    document: noop, window: noop, navigator: { language: lang }, location: { hash: '', search: '' }, matchMedia: () => ({ matches: false, addEventListener() {} }),
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    addEventListener() {}, removeEventListener() {}, requestAnimationFrame: () => 0,
  });
  const src = FILES.map(f => inline(read(f))).join('\n;\n');
  const tail = `\n;({ MODELS, RUBRIC, POOL, SEED, JD, critOf, critParts, scoreTotal, b, say })`;
  cached = vm.runInContext(src + tail, ctx, { filename: 'tryout-app.js' });
  return cached;
}
