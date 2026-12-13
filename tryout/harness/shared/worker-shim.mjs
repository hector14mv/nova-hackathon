// engine.checkCode() runs the starter code and the solution in a browser Web Worker built from a Blob URL.
// Node has no global Worker, so this shim gives it one on top of worker_threads. The product's own sandbox
// (no fetch, only the challenge's files and node:test/node:assert can be required) runs unchanged inside it.
import { resolveObjectURL } from 'node:buffer';
import { Worker as NodeWorker } from 'node:worker_threads';

const PRELUDE = `
const { parentPort } = process.getBuiltinModule('node:worker_threads');
const listeners = {};
globalThis.self = globalThis;
globalThis.postMessage = d => parentPort.postMessage(d);
globalThis.addEventListener = (t, f) => { (listeners[t] ||= []).push(f); };
process.on('unhandledRejection', r => (listeners.unhandledrejection || []).forEach(f => f({ reason: r, preventDefault() {} })));
`;

class ShimWorker {
  constructor(url) {
    this.onmessage = null; this.onerror = null;
    resolveObjectURL(url).text().then(code => {
      // 64 MB heap and the 6 s timer in engine.js bound a runaway challenge.
      this.w = new NodeWorker(PRELUDE + code, { eval: true, resourceLimits: { maxOldGenerationSizeMb: 64 }, env: {} });
      this.w.on('message', data => this.onmessage?.({ data }));
      this.w.on('error', e => this.onerror?.({ message: String(e?.message || e), preventDefault() {} }));
      if (this.dead) this.w.terminate();
    });
  }
  terminate() { this.dead = true; this.w?.terminate(); }
}

export function installWorkerShim() { if (typeof globalThis.Worker === 'undefined') globalThis.Worker = ShimWorker; }
