// "局面を作る": set up any position by hand (from a book, a video, another app), then ask the engine, look for a mate, or play on from it.
import { h, btn, icon, iconBtn, rich, sheet, toast, copy as clip } from './ui.js';
import { S, save } from './store.js';
import { Board, komaEl } from './board.js';
import { START, HAND_ORDER, LONG, PROMOTABLE, fromSfen, toSfen, kingAt, kingCapture, inCheck, isMate, stuck, legalMoves } from './rules.js';
import * as E from './engine.js';
import * as A from './analysis.js';
import { player, adviceCard } from './game.js';
import { newGame } from './play.js';
import { back } from './app.js';
const FULL = { R: 2, B: 2, G: 4, S: 4, N: 4, L: 4, P: 18, K: 2 }, KINGS = '4k4/9/9/9/9/9/9/9/4K4 b - 1', plain = t => t.replace('+', '');
const copy = st => ({ board: st.board.slice(), hands: st.hands.map(x => ({ ...x })), turn: st.turn });
// pieces that are neither on the board nor in a hand
function rest(st) { const n = { ...FULL }; for (const p of st.board) if (p) n[plain(p.t)]--; for (const x of st.hands) for (const t of HAND_ORDER) n[t] -= x[t] || 0; return n; }
// what is wrong with the position, or ''
export function faults(st) {
  const k = [0, 1].map(s => st.board.filter(p => p && p.t === 'K' && p.s === s).length); if (k[1 - st.turn] !== 1 || k[st.turn] > 1) return '玉は、おたがいに1枚ずつ必要です。'; if (!k[st.turn]) return '玉は、おたがいに1枚ずつ必要です。';
  for (let i = 0; i < 81; i++) { const p = st.board[i]; if (p && stuck(p.t, i, p.s)) return `${LONG[p.t]}が、もう動けない場所にあります。`; }
  for (const s of [0, 1]) for (let c = 0; c < 9; c++) if (st.board.filter((p, i) => p && p.s === s && p.t === 'P' && i % 9 === c).length > 1) return `${9 - c}筋に、${s ? '後手' : '先手'}の歩が2枚あります（二歩）。`;
  if (kingCapture(st)) return `手番の側が、もう玉を取れる形です。${st.turn ? '先手' : '後手'}の玉が王手になっていないか、確かめてください。`; return '';
}
export function render(root) {
  let st = START; try { st = fromSfen(S.edit || START); if (st.board.length !== 81) throw 0; } catch { st = fromSfen(START); } st = copy(st); let sel = null, alive = true, busy = false, arrow = null; const past = [];
  const bd = new Board({ trays: false, coords: true, can: () => false, quiet: true, check: false, onTap: tap }), rows = [1, 0].map(s => h('div.edh')), box = h('div.edh.edb'), tip = h('div.edt'), turn = h('div.seg.edn'), foot = h('div.foot.edf');
  root.append(h('header.ltop', iconBtn('back', 'もどる', () => back('log')), h('h1', '局面を作る'), h('div.sp'), iconBtn('undo', '1つもどす', () => { if (past.length) { st = past.pop(); sel = null; draw(); } }), iconBtn('gear', 'メニュー', menu)), rows[0], bd.el, rows[1], box, tip, turn, foot);
  const keep = () => { past.push(copy(st)); if (past.length > 60) past.shift(); }, inBox = () => sel && sel.from == null && sel.s == null, left = () => sel.from != null ? 0 : inBox() ? rest(st)[sel.t] : st.hands[sel.s][sel.t];
  // sel: { from } on the board, { t, s } in a hand, { t, as, pro } in the box
  function take() { if (sel.from != null) st.board[sel.from] = null; else if (!inBox()) st.hands[sel.s][sel.t]--; }   // pieces in the box are simply the ones not counted yet
  function change(i, f) { keep(); const p = st.board[i]; st.board[i] = f(p); if (st.board.filter(q => q && q.t === 'K' && q.s === st.board[i].s).length > 1) { st = past.pop(); toast('玉は、おたがいに1枚ずつだよ'); } draw(); }
  const promote = i => change(i, p => ({ t: p.t[0] === '+' ? plain(p.t) : '+' + p.t, s: p.s })), turnIt = i => change(i, p => ({ t: p.t, s: 1 - p.s }));
  function tap(i) {
    if (busy) return; const p = st.board[i]; if (!sel) { if (p) { sel = { from: i }; draw(); } return; } if (sel.from === i) { sel = null; draw(); return; }
    let w = sel.from != null ? st.board[sel.from] : { t: sel.pro ? '+' + sel.t : sel.t, s: sel.s ?? sel.as }; if (w.t === 'K' && sel.from == null && kingAt(st, w.s) >= 0) w = { t: 'K', s: 1 - w.s };
    if (p && inBox() && p.t === w.t && p.s === w.s) { sel = { from: i }; draw(); return; } if (p && p.t === 'K' && w.t !== 'K') { sel = { from: i }; draw(); return; }   // a king is never covered by accident
    keep(); take(); st.board[i] = w; if (sel.from != null) sel = { from: i }; else if (!left()) sel = null; draw();
  }
  function toHand(s) { if (!sel || (sel.s === s && sel.from == null)) return; const t = plain(sel.from != null ? st.board[sel.from].t : sel.t); if (t === 'K') return toast('玉は持ち駒にできないよ'); keep(); take(); st.hands[s][t] = (st.hands[s][t] || 0) + 1; if (sel.from != null || !left()) sel = null; draw(); }
  function toBox() { keep(); take(); sel = null; draw(); }
  const pieces = (n, s) => HAND_ORDER.concat(s == null ? ['K'] : []).filter(t => n[t] > 0).map(t => { const on = sel && sel.from == null && sel.t === t && (sel.s ?? null) === s; return h('button', { type: 'button', class: 'edp' + (s === 1 ? ' r' : '') + (on ? ' on' : ''), 'aria-label': `${LONG[t]} ${n[t]}枚`, onclick: e => { e.stopPropagation(); if (busy) return; if (s != null && sel && !on) return toHand(s); sel = on ? null : s == null ? { t, as: sel && sel.as || 0 } : { t, s }; draw(); } }, komaEl(t, s || 0), n[t] > 1 && h('em', n[t])); });
  const small = (t, f, on) => h('button', { type: 'button', class: 'edc' + (on ? ' on' : ''), onclick: f, 'aria-pressed': on == null ? null : String(!!on) }, t);
  function draw() {
    bd.clear(); bd.show(st, []); if (sel && sel.from != null) bd.mark([[sel.from, 'hi']]); const n = rest(st), p = sel && sel.from != null ? st.board[sel.from] : null;
    rows.forEach((e, k) => { const s = 1 - k; e.className = 'edh' + (sel ? ' in' : ''); e.onclick = () => toHand(s); e.replaceChildren(h('b', s ? '後手の' : '先手の', h('br'), '持ち駒'), h('div', pieces(st.hands[s], s))); });
    const inside = pieces(n, null); box.replaceChildren(h('b', '駒箱'), inside.length ? h('div', inside) : h('button', { type: 'button', class: 'edz', onclick: () => { keep(); sel = null; st = copy(fromSfen(KINGS)); draw(); } }, '玉だけ残して、ぜんぶしまう'));
    tip.replaceChildren(...(p ? [PROMOTABLE.has(plain(p.t)) && small(p.t[0] === '+' ? '成りをもどす' : '成る', () => promote(sel.from)), small('向きを変える', () => turnIt(sel.from)), small('駒箱へ', toBox)] : inBox() ? [small('先手の駒', () => { sel.as = 0; draw(); }, !sel.as), small('後手の駒', () => { sel.as = 1; draw(); }, !!sel.as), PROMOTABLE.has(sel.t) && small('成り', () => { sel.pro = !sel.pro; draw(); }, !!sel.pro)] : [h('span', sel ? '置きたいマスをタップ' : '駒をタップして、置きたい場所をタップ')]));
    turn.replaceChildren(...[['先手の番', 0], ['後手の番', 1]].map(([t, v]) => h('button', { type: 'button', class: st.turn === v ? 'on' : '', 'aria-pressed': String(st.turn === v), onclick: () => { if (st.turn !== v) { keep(); st.turn = v; draw(); } } }, t)));
    foot.replaceChildren(h('div.row', btn('AIに聞く', ask, 'gr pri'), btn('詰みをさがす', mate, 'gr sub'), btn('ここから対局', start, 'gr red'))); S.edit = toSfen(st); save();
  }
  const bad = () => { const t = faults(st); if (t) { sheet({ title: 'この形では、しらべられません', body: h('p', t), actions: [['直す', 1, 'pri']] }); return true; } if (isMate(st)) { sheet({ title: 'もう詰んでいます', body: h('p', `${st.turn ? '後手' : '先手'}の玉は、どこにも逃げられません。`), actions: [['とじる', 1, 'pri']] }); return true; } if (!legalMoves(st).length) { toast('動かせる駒がありません'); return true; } return false; };
  async function think(t, f) { if (busy || bad()) return; busy = true; const w = h('p.ctr.edw', t); foot.replaceChildren(w); try { await E.start(); await f(copy(st)); } catch (e) { if (alive && !(e instanceof E.Cancelled)) sheet({ title: 'AIが動きませんでした', body: h('p', String(e.message || e)), actions: [['とじる', 1, 'pri']] }); } busy = false; if (alive) { draw(); if (arrow) bd.hintMove(arrow, 'gold'); arrow = null; } }
  const ask = () => think('AIが考えています…', async x => { const a = await A.advise(x, null, x.hands.some(q => Object.values(q).some(Boolean)) ? 99 : 24, null); if (!alive) return; if (!a) return toast('この局面の答えは出ませんでした'); const v = await adviceCard(a, x, x.turn === 1, `${x.turn ? '後手' : '先手'}の番。「あなた」は、手番の側のことです。`); if (v) arrow = a.best.m; });
  const mate = () => think('詰みがあるか、さがしています…', async x => { const L = await E.mate(x, 700000); if (!alive) return; const ok = L && L.length, c = inCheck(x, x.turn) && !ok;
    await sheet({ title: ok ? `${L.length}手詰がありました！` : '詰みは見つかりませんでした', body: h('div', ok ? [h('p.small.sub', '王手を続けて、かならず詰ませられます。'), player(x, A.lineOf(x, L, null, x.turn, 40), x.turn === 1)] : h('p', c ? 'いまは王手されているので、まず玉を守りましょう。' : 'しらべた範囲では、王手を続けて詰ます手順はありません。「AIに聞く」で、いい手をさがしてみよう。')), actions: [['とじる', 1, 'pri']] }); });
  async function start() { if (busy || bad()) return; const v = await sheet({ title: 'ここから対局', body: h('p.small.sub', `Lv.${S.reco || 1}のAIと対局します。レベルは「対局」の画面で変えられます。`), wide: true, actions: [[`${st.turn ? '後手' : '先手'}（次に指す側）を持つ`, 'a', 'pri'], [`${st.turn ? '先手' : '後手'}を持つ`, 'b', 'sub'], ['二人で対戦', 'c', 'sub']] }); if (v) newGame(v === 'c' ? { mode: 'two', base: toSfen(st) } : { level: Math.min(20, S.reco || 1), base: toSfen(st), side: String(v === 'a' ? st.turn : 1 - st.turn) }); }
  function menu() { sheet({ title: '局面を作る', body: h('p.small.sub', 'はじめの形をえらんで、そこから直していこう。'), wide: true, actions: [['平手の最初の形', 'start', 'sub'], ['玉だけ（ほかは駒箱）', 'kings', 'sub'], ['詰将棋の形（残りは玉方の持ち駒）', 'tsume', 'sub'], ['先手と後手を入れかえる', 'swap', 'sub'], ['局面の文字（SFEN）をコピー', 'copy', 'sub'], ['局面の文字（SFEN）を貼り付け', 'paste', 'sub'], ['とじる', 0, 'pri']] }).then(v => { if (!v) return; if (v === 'copy') return clip('sfen ' + toSfen(st)); if (v === 'paste') return paste(); keep(); sel = null; if (v === 'start') st = copy(fromSfen(START)); if (v === 'kings') st = copy(fromSfen(KINGS)); if (v === 'tsume') { const n = rest(st); for (const t of HAND_ORDER) st.hands[1][t] = (st.hands[1][t] || 0) + n[t]; } if (v === 'swap') st = { board: st.board.map((_, i) => { const p = st.board[80 - i]; return p && { t: p.t, s: 1 - p.s }; }), hands: [st.hands[1], st.hands[0]], turn: 1 - st.turn }; draw(); }); }
  function paste() { let t; sheet({ title: '局面を貼り付け', body: end => h('div', h('p.small.sub', 'ほかのアプリでコピーした「SFEN」の文字を貼り付けてください。'), t = h('textarea.ta', { rows: 4, id: 'sfenin', placeholder: 'sfen lnsgkgsnl/1r5b1/…' }), h('div.acts', btn('やめる', () => end(), 'sub'), btn('読みこむ', () => { const m = t.value.match(/([1-9a-zA-Z+]+(?:\/[1-9a-zA-Z+]+){8})(?:\s+([bw]))?(?:\s+(\S+))?/); try { const x = fromSfen(`${m[1]} ${m[2] || 'b'} ${m[3] || '-'} 1`); if (x.board.length !== 81 || x.board.some(p => p && !LONG[p.t]) || Object.values(rest(x)).some(n => n < 0)) throw 0; keep(); st = copy(x); sel = null; end(); draw(); } catch { toast('局面を読みとれませんでした'); } }, 'pri'))) }); }
  draw(); return () => { alive = false; E.cancel(); bd.destroy(); };
}
