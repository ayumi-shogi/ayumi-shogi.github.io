// The card that explains one move. A single board at the top shows everything: tap a reason and its squares light up, tap a move and play goes on from there.
import { h, btn, iconBtn, icon, rich, sheet } from './ui.js';
import { S } from './store.js';
import { Board } from './board.js';
import { apply } from './rules.js';
import { gloss } from './words.js';
import * as A from './analysis.js';
// green always means good for the reader and red bad, whoever made the move
const SWAP = { gold: 'red', red: 'gold', ok: 'ng', ng: 'ok', pt: 'pr' };
const last = m => m.drop ? [m.to] : [m.from, m.to];
// draws what a reason talks about. v: see facts(); o: { before, m, after, prev }
export function paint(b, v, o, foe) {
  const c = x => foe && x in SWAP ? SWAP[x] : x, w = v || { b: 1, a: [[o.m.drop ? null : o.m.from, o.m.to, 'gold']] };
  b.show(w.b ? o.before : o.after, w.b ? (o.prev != null ? [o.prev] : []) : last(o.m)); b.clear(); if (w.m) b.mark(w.m.map(([i, k]) => [i, c(k)])); if (w.a && w.a.length) b.arrows(w.a.map(([f, t, k = '']) => [f, t, c(k)]));
}
// numbered reasons; pick(reason, element) is called with the one that was tapped
export function reasons(texts, pick) {
  const E = texts.map((t, i) => { const e = h('li', { onclick: x => { if (!x.target.closest('.term,.def')) pick(t, e); } }, h('button.n', { type: 'button', 'aria-label': `理由${i + 1}を盤で見る` }, String(i + 1)), gloss(rich(t, 'p'))); return e; });
  return Object.assign(h('ul.num', E), { first: () => pick(texts[0], E[0]) });
}
export class Stage {
  constructor(flip, reader) {   // reader: the side that is called "you"
    this.b = new Board({ trays: true, flip, quiet: true, names: [0, 1].map(s => reader == null ? '' : s === reader ? 'あなた' : '相手') }); this.cap = h('span.gr.ctr.small.sub'); this.k = 0; this.L = null; this.busy = false; this.on = null; this.fwd = iconBtn('next', '1手すすむ', () => this.to(this.k + 1), 'fwd');
    this.el = h('div.stg2', this.b.el, h('div.row.plc', iconBtn('first', '最初', () => this.to(0)), iconBtn('back', '1手もどる', () => this.to(this.k - 1)), this.cap, this.fwd));
  }
  light(e) { this.on?.classList.remove('on'); this.on = e; e?.classList.add('on'); }
  still(v, o, foe, e, note) { this.b.stop(); this.busy = false; this.k = 0; this.light(e); paint(this.b, v, o, foe); this.cap.textContent = note || 'ほかの番号も、タップしてみよう'; }
  reasons(texts, vis, o, foe) { return reasons(texts, (t, e) => this.still(vis && vis.get(t), o, foe, e, texts.length > 1 ? '' : '青いボタンで、つづきが見られるよ')); }
  // the moves of a line as buttons; the first line given is the one the blue button plays
  line(start, L, note) { const me = { start, L, note }; me.E = L.rows.map((r, i) => h('button', { type: 'button', class: r.me ? 'me' : '', onclick: () => { this.L = me; this.to(i + 1, true); } }, h('b', r.t), r.tag && h('small', r.tag))); this.L ||= me; return h('div', h('ol.pv', me.E.map(e => h('li', e))), L.sum && rich(L.sum, 'p')); }
  async to(n, jump) {
    const p = this.L; if (!p || this.busy) return; const R = p.L.rows, N = R.length; if (n < 0 || n > N) return; const at = i => i ? R[i - 1].st : p.start, was = this.k; this.k = n; this.light(p.E[n - 1]); this.cap.textContent = n ? `${p.note || 'このあと'}　${n}／${N}手` : 'はじめの局面';
    if (n && (n === was + 1 || jump)) { this.b.show(at(n - 1), n > 1 ? last(R[n - 2].m) : []); this.b.clear(); this.busy = true; await this.b.play(R[n - 1].m, at(n), Math.min(500, S.set.speed)); this.busy = false; } else { this.b.stop(); this.b.show(at(n), n ? last(R[n - 1].m) : []); this.b.clear(); }
  }
}
// plays a line on a board of its own, step by step
export function player(start, L, flip, note) { const s = new Stage(flip), l = s.line(start, L, note); s.b.show(start); s.cap.textContent = note || '青いボタンで進めてみよう'; s.el.className = 'plr0'; return h('div.plr', s.el, l); }

const badge = k => { const [m] = A.GRADES[k] || ['…']; return h('i', { class: 'gd ' + (k || 'w') }, m); }, sec = (t, ...k) => h('section.sc', h('h3', t), ...k);
// The card about one move: what it does, why it is good or bad, how play would go on. o: before, m, prev, ply, after, t (name), a, b (views), k (grade)
// who: 'me' or 'foe' made it; trial: it was only tried out, so the better move stays hidden until asked for
export function moveCard(o, who, flip, trial) {
  const again = trial === 'review' || trial === 'nice', keep = trial === 'nice'; if (again) trial = null;   // a move of a finished game: everything is shown, and play can go on from there
  const mine = who === 'me', R = 1 - o.before.turn, reader = mine ? o.before.turn : R, [, gt] = A.GRADES[o.k] || ['…', '確認中'], st = new Stage(flip, reader), told = A.told(o, mine), does = st.reasons([...(o.bk && !mine ? [`相手は**${o.bk.name}**の形を作っています（${o.bk.why}）。`] : []), ...told], told.vis, o, !mine);
  const what = sec('この手がしていること', does, o.rnd && !mine && h('p.sub.small', 'このレベルのAIは、ときどき深く考えずに指します。')), body = []; let first = does.first;
  if (o.b && o.b.king) body.push(sec('気をつけて！', rich(mine ? '玉に相手の駒がとどいています。このあと**玉を取られて、負け**になってしまいます。' : 'あなたの駒が、相手の玉にとどいています。**玉を取れば、勝ち**です！', 'p')), what);
  else if (o.a && o.b && !o.a.king) {
    const s = mine ? -o.b.s : o.b.s, good = o.k === 'best' || o.k === 'good', L = A.lineOf(o.after, o.b.pv, o.m.to, reader), n = good ? null : A.named(o.before, o.a.pv[0], o.prev), q = n && A.lineOf(o.before, o.a.pv, o.prev, reader), c = n && A.cost(o, o.k, L, q, trial ? '' : n.t, mine), r0 = L.rows[0];
    const stand = h('p.stnd', h('small', 'このあとの形勢'), rich(A.standing(s), 'b')), then = L.rows.length ? sec(good ? 'このあとの進み方（予想）' : mine ? 'なぜ良くない？ こう指されるから' : 'なぜ悪い？ こう指せるから', c && rich(c, 'p'), st.line(o.after, L, good ? 'このあと' : mine ? 'こう指されると' : 'こう指せば')) : null;
    if (good || !then) body.push(what, stand, then); else { body.push(stand, then, what); first = () => st.still({ a: [[r0.m.drop ? null : r0.m.from, r0.m.to, mine ? 'red' : 'gold']] }, o, false, null, mine ? `次に ${r0.t} がきびしい` : `次に ${r0.t} がチャンス`); }   // for a mistake the punishment comes first
    if (n) { const more = () => { const y = apply(o.before, n.m), F = A.facts(o.before, n.m, y, o.prev, mine, o.ply), X = mine ? A.better(o, n, y, L, q) : null; if (X) F.vis.set(X[0], X[1]); const T = st.reasons([...(X ? [X[0]] : []), ...F], F.vis, { before: o.before, m: n.m, after: y, prev: o.prev }, !mine); if (trial) setTimeout(T.first); return sec(`${trial || mine ? 'もっと良い手' : '相手はこう指すべきだった'}：${n.t}`, T, st.line(o.before, q, 'こう進めば')); }; if (!trial) body.push(more()); else { const b = btn('もっと良い手を見る（答え）', () => { const e = more(); b.replaceWith(e); }, 'gold w mt', 'bulb'); body.push(b); } }
  } else body.push(what);
  const card = h('div.det', h('div.dh', badge(o.k), h('div', h('b', o.t), h('span', mine ? gt : ({ best: 'いちばんいい手', good: '良い手', ok: '少しゆるい手', bad: '悪い手。チャンス！', awful: '大きなミス。大チャンス！' }[o.k] || '確認中')))), st.el, h('div.dtx', body)); first();
  return sheet({ body: card, cls: 'ex' + (trial ? '.fix' : ''), actions: trial === 'game' ? [['やめる', 0, 'sub'], ['ほかの手も', 'more', 'sub'], ['この手を指す', 'go', 'pri']] : again ? [keep ? ['画像で送る', 'pic', 'sub'] : ['ここから指し直す', 'replay', 'sub'], ['とじる', 0, 'pri']] : trial ? [['もどる', 0, 'pri']] : [['とじる', 1, 'pri']] });
}
// The recommended move with its reasons, the other side's threat and the expected play. Resolves to 1 when the arrow is wanted.
export function adviceCard(a, x, flip, note, prev = null) {
  const st = new Stage(flip, x.turn), o = { before: x, m: a.best.m, after: apply(x, a.best.m), prev }, why = st.reasons([...a.why], a.why.vis, o, false), t = a.threat, y = t && { before: t.st, m: t.m, after: apply(t.st, t.m), prev }, F = t && A.facts(t.st, t.m, y.after, null, false, 99);
  const card = h('div.det', h('div.dh', h('i.gd.best', icon('bulb')), h('div', h('b', a.best.t), h('span', 'おすすめの手'))), note && h('p.small.sub', note), st.el, h('div.dtx', sec('この手の理由', why), a.line.rows.length > 0 && sec('このあとの予想', h('p.stnd', h('small', '形勢'), rich(A.standing(a.v.s), 'b')), st.line(x, a.line, 'このあと')), t && sec(`相手のねらい：${t.t}`, rich(t.mate ? '何もしないと、**ここから詰まされて**しまいます。' : '何もしないと、次にこう指されます。', 'p'), st.reasons([...F], F.vis, y, true)))); why.first();
  return sheet({ body: card, cls: 'ex', actions: [['盤に矢印を出す', 1, 'sub'], ['とじる', 0, 'pri']] });
}
