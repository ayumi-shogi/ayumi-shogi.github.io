// Talks to the engine worker. One request at a time; cancel() drops everything.
import { toSfen, toUsi, kingCapture, legalMoves } from './rules.js';
let w = null, ready = null, mod = null, bytes = null, id = 0, cur = null, queue = []; const waiters = new Set();
export let state = 'off';
export const onState = f => { waiters.add(f); return () => waiters.delete(f); };
const setState = s => { state = s; for (const f of waiters) f(s); };
async function fetchBytes() { if (bytes) return bytes; const r = await fetch('engine.wasm'); if (!r.ok) throw new Error('読み込めませんでした'); return bytes = await r.arrayBuffer(); }
const SIMD = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);   // tiny module: does this device know the fast instructions?
export function start() {
  return ready ||= (async () => {
    if (typeof WebAssembly !== 'object' || !WebAssembly.validate(SIMD)) throw new Error('この端末ではAIを動かせません。スマホの更新をすると動くことがあります（iPhoneはiOS 16.4以上）。レッスンや問題は、そのまま使えます。');
    setState('loading'); const init = mod ? { t: 'init', tt: 32, mod } : { t: 'init', tt: 32, bytes: await fetchBytes() };
    await new Promise((ok, ng) => { w = new Worker('worker.js'); w.onerror = e => ng(new Error(e.message || 'worker')); w.onmessage = ({ data: d }) => {
      if (d.t === 'ready') { mod = d.mod; bytes = null; setState('ready'); ok(); } else if (d.t === 'info') { if (cur && cur.id === d.id && cur.info) cur.info(d.r); }
      else if (d.t === 'r') { if (cur && cur.id === d.id) { const c = cur; cur = null; c.ok(d.r); pump(); } } else if (d.t === 'err') { const e = new Error(d.m); if (cur) { const c = cur; cur = null; c.ng(e); pump(); } else ng(e); } }; w.postMessage(init); });
  })().catch(e => { kill(); setState('error'); throw e; });
}
function kill() { w?.terminate(); w = null; ready = null; if (state !== 'error') setState('off'); }
function pump() { if (cur || !queue.length) return; cur = queue.shift(); w.postMessage({ ...cur.msg, id: cur.id }); }
export class Cancelled extends Error {}
export function cancel() { const old = queue; queue = []; if (cur) { const c = cur; cur = null; kill(); c.ng(new Cancelled('cancel')); } for (const q of old) q.ng(new Cancelled('cancel')); }
async function ask(msg, info) { await start(); return new Promise((ok, ng) => { queue.push({ id: ++id, msg, ok, ng, info }); pump(); }); }
// g: { sfen, moves:[...], foul } or a plain state
const place = g => g.board ? { pos: toSfen(g) } : g.foul ? { pos: toSfen(g.st) } : { pos: g.sfen + (g.moves.length ? ' moves ' + g.moves.map(toUsi).join(' ') : ''), alt: toSfen(g.st) };
export const level = (g, lv) => ask({ t: 'level', lv, ...place(g) });
// o: nodes, ms, depth, multi, cap (a time limit for slow phones on top of the nodes)
export const go = (g, o = {}, info) => ask({ t: 'go', ...o, ms: o.ms || o.cap || 0, info: !!info, ...place(g) }, info);
export const mate = (g, nodes = 100000) => ask({ t: 'mate', nodes, ...place(g) });
export const fresh = () => ask({ t: 'new' });
// analysis of a single position: { s, pv, alt:[{s,pv}] }. Handles positions the engine refuses.
export async function look(st, nodes = 150000, multi = 1) {
  if (kingCapture(st)) return { s: 32000, pv: [], king: true, alt: [] };
  if (!legalMoves(st).length) return { s: -32000, pv: [], mated: true, alt: [] };
  const r = await go(st, { nodes: nodes * (multi > 1 ? 1.6 : 1), multi, cap: nodes >= 100000 ? 2600 : 1400 }); if (!r || !r.pv.length) return null; return { s: r.pv[0].s, pv: r.pv[0].m, d: r.d, alt: r.pv.slice(1).map(p => ({ s: p.s, pv: p.m })) };
}
export const isMateScore = s => Math.abs(s) > 31000;
export const winRate = s => isMateScore(s) ? (s > 0 ? 1 : 0) : 1 / (1 + Math.exp(-s / 600));
