// Everything the player has done, kept on this device. Old saves ('shogi-v1', 'shogi-tsume') are taken over once.
import { today } from './ui.js';
const KEY = 'ippo-v1';
const fresh = () => ({ v: 1, at: 0, born: Date.now(), start: null, goal: 1, days: {}, xp: 0, lessons: {}, solved: {}, srs: [], rate: { r: 600, n: 0 }, rush: 0, coord: 0, elo: null, tips: {}, dojo: {}, col: {}, quest: null, edit: '', lv: {}, reco: 1, game: null, games: [], net: [], badges: {},
  set: { speed: 700, sound: true, bgm: 0, koma: 'ichi', board: 'kaya', mode: 'auto', check: true, guard: false, danger: false, gauge: false, explain: false, coords: true, big: false } });
let mem = null; const subs = new Set();
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
function load() {
  const d = read(KEY), s = Object.assign(fresh(), d || {}); s.set = Object.assign(fresh().set, (d || {}).set);
  if (!d) {
    const g = read('shogi-v1'), t = read('shogi-tsume');
    if (g && Array.isArray(g.moves) && !g.result) s.game = { mode: g.mode === 'pvp' ? 'two' : 'ai', level: g.level === 'max' ? 21 : Math.min(20, (+g.level || 1)), sec: g.sec || 10, human: g.human || 0, hc: 'none', explain: !!g.practice, flip: !!g.flip, moves: g.moves, at: Date.now(), old: true };
    if (Array.isArray(t)) for (const id of t) s.solved['o' + id] = 1;
    if (g || (t && t.length)) s.known = true;
  }
  return s;
}
export const S = new Proxy({}, { get: (_, k) => (mem ||= load())[k], set: (_, k, v) => { (mem ||= load())[k] = v; return true; } });
let timer = 0;
export function save(now) { mem ||= load(); mem.at = Date.now(); clearTimeout(timer); if (now) write(KEY, mem); else timer = setTimeout(() => write(KEY, mem), 120); for (const f of subs) f(mem); }
export const onSave = f => subs.add(f);
addEventListener('pagehide', () => { if (mem && mem.at) write(KEY, mem); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mem && mem.at) write(KEY, mem); });
export const dump = () => (mem ||= load());
// set.stats === false: this device is not counted (the switch on 「このアプリについて」, app/site/stats.js). That stays, whatever happens to the rest.
const quiet = f => { const off = (mem ||= load()).set.stats === false; f(); if (off) mem.set.stats = false; save(true); };
export function replace(d) { if (!d || d.v !== 1 || typeof d.lessons !== 'object') return false; quiet(() => { mem = Object.assign(fresh(), d); mem.set = Object.assign(fresh().set, d.set); }); return true; }
export function wipe() { quiet(() => { mem = fresh(); }); }

// ----- days, xp, rank -----
export function day(k = today()) { return S.days[k] ||= { xp: 0, l: 0, q: 0, g: 0 }; }
export const peek = k => S.days[k] || { xp: 0, l: 0, q: 0, g: 0 };
export function gain(xp, kind, n = 1) { const d = day(); d.xp += xp; if (kind) d[kind] += n; S.xp += xp; const full = d.l >= S.goal && d.q >= 3 && d.g >= 1; if (full && !d.full) { d.full = 1; d.xp += 30; S.xp += 30; save(); return true; } save(); return false; }
export function streak() { let n = 0; const d = new Date(); if (!peek(today(d)).xp) d.setDate(d.getDate() - 1); while (peek(today(d)).xp) { n++; d.setDate(d.getDate() - 1); } return n; }
export const RANKS = [['P', '歩兵', 0], ['L', '香車', 120], ['N', '桂馬', 300], ['S', '銀将', 600], ['G', '金将', 1000], ['B', '角行', 1600], ['R', '飛車', 2400], ['+B', '龍馬', 3400], ['+R', '龍王', 4800], ['K', '玉将', 6500]];
export function rank(xp = S.xp) { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][2]) i++; const a = RANKS[i], b = RANKS[i + 1]; return { i, t: a[0], name: a[1], from: a[2], to: b ? b[2] : null, next: b && b[1] }; }

// ----- spaced review of things answered wrongly -----
const STEP = [0, 1, 3, 7, 16, 35];
export function srsAdd(id, data) { const o = S.srs.find(x => x.id === id); if (o) { o.b = 0; o.due = Date.now(); } else S.srs.push({ id, b: 0, due: Date.now(), ...data }); if (S.srs.length > 300) S.srs.splice(0, S.srs.length - 300); save(); }
export function srsDone(id, ok) { const o = S.srs.find(x => x.id === id); if (!o) return; if (ok) { o.b++; if (o.b >= STEP.length) S.srs = S.srs.filter(x => x !== o); else o.due = Date.now() + STEP[o.b] * 864e5; } else { o.b = 0; o.due = Date.now() + 6e5; } save(); }
export const srsDue = () => S.srs.filter(x => x.due <= Date.now());

// Joins two saves: the newer one wins, but finished work is never lost.
export function merge(a, b) {
  const n = (b.at || 0) > (a.at || 0) ? b : a, o = n === a ? b : a, r = JSON.parse(JSON.stringify(n));
  for (const [k, v] of Object.entries(o.lessons || {})) { const x = r.lessons[k]; if (!x) r.lessons[k] = v; else { x.n = Math.max(x.n, v.n); x.best = Math.min(x.best, v.best); } }
  for (const [k, v] of Object.entries(o.solved || {})) r.solved[k] = Math.max(r.solved[k] || 0, v); for (const [k, v] of Object.entries(o.days || {})) { const x = r.days[k] ||= { xp: 0, l: 0, q: 0, g: 0 }; for (const f of ['xp', 'l', 'q', 'g', 'full']) if (v[f]) x[f] = Math.max(x[f] || 0, v[f]); }
  for (const [k, v] of Object.entries(o.lv || {})) if (!r.lv[k] || r.lv[k].w + r.lv[k].l < v.w + v.l) r.lv[k] = v; const ids = new Set(r.games.map(g => g.id)); r.games = r.games.concat((o.games || []).filter(g => !ids.has(g.id))).sort((x, y) => y.at - x.at).slice(0, 200);
  r.col ||= {}; for (const [k, v] of Object.entries(o.col || {})) r.col[k] = Math.max(r.col[k] || 0, v); r.dojo = { ...o.dojo, ...r.dojo }; for (const k of ['xp', 'rush', 'coord', 'bestStreak', 'reco', 'qn']) r[k] = Math.max(r[k] || 0, o[k] || 0); if (o.elo && (!r.elo || o.elo.n > r.elo.n)) r.elo = o.elo; r.start ||= o.start; r.game ||= o.game; return r;
}

// ----- how strong is the player? one level = 200 points -----
export function rated(level, win, helped) {   // win: 1, 0 (draw), -1
  const e = S.elo ||= { r: 200 * (S.reco || 1), n: 0, h: [] }, x = 1 / (1 + 10 ** ((200 * level - e.r) / 400)), k = (e.n < 8 ? 110 : e.n < 20 ? 70 : 45) * (helped ? .5 : 1);
  e.r = Math.max(60, Math.min(4300, e.r + k * ((win + 1) / 2 - x))); e.n++; e.h.push([Date.now(), Math.round(e.r)]); if (e.h.length > 300) e.h.splice(0, e.h.length - 300); return e.r;
}
export const strength = () => S.elo && S.elo.n ? S.elo.r / 200 : null;
