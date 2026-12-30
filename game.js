// A game: against the engine or between two people, with optional teaching help.
import { h, btn, iconBtn, icon, rich, sheet, ask, wait, toast } from './ui.js';
import { S, save, gain, rated } from './store.js';
import { Board, mini } from './board.js';
import { ippo } from './mascot.js';
import { HANDICAPS, LONG, VALUE, setup, fromSfen, toSfen, apply, legalMoves, inCheck, kingAt, kingCapture, stateKey, notation, toUsi, exchange, isMate, sqName, loose } from './rules.js';
import { mates1 } from './tsume.js';
import * as E from './engine.js';
import * as A from './analysis.js';
import { levelName } from './levels.js';
import { opening, progress, pickPlan } from './openings.js';
import { aims } from './learn.js';
import { chara, castOf } from './chara.js';
import { collect, quest, questText } from './stamps.js';
import { castleOf } from './motif.js';
import { barSheet } from './tour.js';
import { adReady, adShow } from './ads.js';
import { go, back } from './app.js';
export const startOf = g => g.base || (HANDICAPS.find(x => x.id === (g.hc || 'none')) || HANDICAPS[0]).sfen;
const sideName = s => s ? '後手' : '先手';
// plays a line on a board of its own, step by step
export function player(start, L, flip, note) {
  let k = 0, busy = false; const b = new Board({ trays: true, flip, quiet: true, coords: false, names: ['', ''] }), rows = [start, ...L.rows.map(r => r.st)], list = h('ol.pv', L.rows.map((r, i) => h('li', h('button', { type: 'button', class: r.me ? 'me' : '', onclick: () => to(i + 1) }, h('b', r.t), r.tag && h('small', r.tag)))));
  const mark = () => list.querySelectorAll('button').forEach((e, i) => e.classList.toggle('on', i === k - 1)); async function to(n) { if (busy || n < 0 || n >= rows.length) return; if (n === k + 1) { busy = true; const m = L.rows[k].m; k = n; mark(); await b.play(m, rows[n], Math.min(500, S.set.speed)); busy = false; } else { k = n; b.show(rows[n], n ? [L.rows[n - 1].m.to] : []); mark(); } }
  b.show(start); return h('div.plr', b.el, h('div.row.plc', iconBtn('first', '最初', () => to(0)), iconBtn('back', '1手もどる', () => to(k - 1)), h('span.gr.ctr.small.sub', note || '青いボタンで進めてみよう'), iconBtn('next', '1手すすむ', () => to(k + 1), 'fwd')), list, L.sum && rich(L.sum, 'p'));
}
const badge = k => { const [m] = A.GRADES[k] || ['…']; return h('i', { class: 'gd ' + (k || 'w') }, m); }, sec = (t, ...k) => h('section.sc', h('h3', t), ...k);
// The card about one move: what it does, why it is good or bad, how play would go on. o: before, m, prev, ply, after, t (name), a, b (views), k (grade)
// who: 'me' or 'foe' made it; trial: it was only tried out, so the better move stays hidden until asked for
export function moveCard(o, who, flip, trial) {
  const mineIt = who === 'me', R = 1 - o.before.turn, reader = mineIt ? o.before.turn : R, [, gt] = A.GRADES[o.k] || ['…', '確認中'], body = [h('div.dh', badge(o.k), h('div', h('b', o.t), h('span', mineIt ? gt : ({ best: 'いちばんいい手', good: '良い手', ok: '少しゆるい手', bad: '悪い手。チャンス！', awful: '大きなミス。大チャンス！' }[o.k] || '確認中')))), sec('この手がしていること', A.listEl([...(o.bk && !mineIt ? [`相手は**${o.bk.name}**の形を作っています（${o.bk.why}）。`] : []), ...A.told(o, mineIt)]))];
  if (o.rnd && !mineIt) body[1].append(h('p.sub.small', 'このレベルのAIは、ときどき深く考えずに指します。'));
  if (o.b && o.b.king) body.push(sec('気をつけて！', rich(mineIt ? '玉に相手の駒がとどいています。このあと**玉を取られて、負け**になってしまいます。' : 'あなたの駒が、相手の玉にとどいています。**玉を取れば、勝ち**です！', 'p')));
  if (o.a && o.b && !o.a.king && !o.b.king) { const s = mineIt ? -o.b.s : o.b.s, good = o.k === 'best' || o.k === 'good', L = A.lineOf(o.after, o.b.pv, o.m.to, reader); body.push(sec('形勢', rich(`この手のあとは「${A.standing(s)}」です。`, 'p')));
    const n = good ? null : A.named(o.before, o.a.pv[0], o.prev), q = n && A.lineOf(o.before, o.a.pv, o.prev, reader), c = n && A.cost(o, o.k, L, q, trial ? '' : n.t, mineIt);
    if (L.rows.length) body.push(sec(good ? 'このあとの進み方（予想）' : mineIt ? 'なぜ良くない？ こう指されるから' : 'なぜ悪い？ こう指せるから', c && rich(c, 'p'), player(o.after, L, flip)));
    if (n) { const more = () => sec(`${trial || mineIt ? 'もっと良い手' : '相手はこう指すべきだった'}：${n.t}`, A.listEl(A.facts(o.before, n.m, apply(o.before, n.m), o.prev, mineIt, o.ply)), player(o.before, q, flip)); if (!trial) body.push(more()); else { const b = btn('もっと良い手を見る（答え）', () => b.replaceWith(more()), 'gold w mt', 'bulb'); body.push(b); } } }
  return sheet({ body: h('div.det', body), cls: trial ? 'fix' : '', actions: trial === 'game' ? [['やめる', 0, 'sub'], ['ほかの手も', 'more', 'sub'], ['この手を指す', 'go', 'pri']] : trial ? [['もどる', 0, 'pri']] : [['とじる', 1, 'pri']] });
}
// The recommended move with its reasons, the other side's threat and the expected play. Resolves to 1 when the arrow is wanted.
export const adviceCard = (a, st, flip, note) => sheet({ body: h('div.det', h('div.dh', h('i.gd.best', icon('bulb')), h('div', h('b', a.best.t), h('span', 'おすすめの手'))), note && h('p.small.sub', note), sec('この手の理由', A.listEl(a.why)), a.threat && sec(`相手のねらい：${a.threat.t}`, rich(a.threat.mate ? '何もしないと、**ここから詰まされて**しまいます。' : '何もしないと、次にこう指されます。', 'p'), A.listEl(A.facts(a.threat.st, a.threat.m, apply(a.threat.st, a.threat.m), null, false, 99))), a.line.rows.length > 0 && sec(`このあとの予想（${A.standing(a.v.s).replace(/\*\*/g, '')}）`, player(st, a.line, flip))), actions: [['盤に矢印を出す', 1, 'sub'], ['とじる', 0, 'pri']] });
export function guardText(st, m) {   // what is likely to go wrong after this move, or null
  const nx = apply(st, m), me = st.turn, got = st.board[m.to] ? VALUE[st.board[m.to].t] : 0; if (kingCapture(nx)) return '玉が取られてしまいます！';
  if (inCheck(nx, 1 - me)) return null; if (mates1(nx).length) return '相手に**1手詰**があります。玉があぶない！';
  let worst = 0, at = -1; nx.board.forEach((p, i) => { if (p && p.s === me && p.t !== 'K') { const v = exchange(nx.board, i, 1 - me); if (v > worst) { worst = v; at = i; } } }); if (worst - got < 3 || at < 0) return null; const p = nx.board[at]; return `${LONG[p.t]}（${sqName(at)}）が取られそうです。`;
}
export function render(root) {
  const g = S.game; if (!g) { back('play'); return; } g.moves ||= []; const ai = g.mode === 'ai', me = ai ? g.human : null, base = startOf(g); let st, keys, checks, text, foul, alive = true, tok = 0, busy = false, res = null, views = {}, stage = 0, last = null, adSeen = false;
  const nameOf = s => ai ? (s === me ? 'あなた' : castOf(g.level).name) : sideName(s), info = { me: null, foe: null, adv: null };
  const bd = new Board({ flip: !!g.flip, loose: true, names: [nameOf(0), nameOf(1)], can: s => !res && !busy && (!ai || s === me), onMove: mine, danger: !!g.danger }); if (ai) { const can = bd.o.can; bd.o.danger = !!g.danger; const d = bd.danger.bind(bd); bd.danger = () => { const o = bd.o.can; bd.o.can = s => s === me; d(); bd.o.can = o; }; bd.o.can = can; }
  const msg = h('div.msg', { 'aria-live': 'polite' }), gauge = h('div.gauge', { hidden: true }, h('i'), h('b')), peek = h('div.peek'), tools = h('div.tools'), gbar = h('div.gbar', { hidden: !(ai && g.guide) }), foe = ai ? castOf(g.level) : null, face = h('div.fc', { 'aria-hidden': 'true' }), talk = h('div.tk', { 'aria-live': 'polite' }), nav = h('div.nv', { hidden: true });
  // a clock for two people: minutes for the whole game, or seconds for every move ('30s'). It starts with the first move and rests while a dialog is open.
  const per = /s$/.test(g.clk || '') ? parseInt(g.clk) : 0, clock = h('span.clk'); let since = 0, beat = 0; if (g.clk && !ai) { g.left ||= per ? [per, per] : [+g.clk, +g.clk]; beat = setInterval(() => { const now = performance.now(), d = since ? (now - since) / 1000 : 0; since = now; if (res || busy || !g.moves.length || document.hidden || document.querySelector('.veil') || d > 5) return; const s = st.turn; g.left[s] = Math.max(0, g.left[s] - d); times(); if (!g.left[s]) { tok++; bd.stop(); finish({ w: 1 - s, t: `時間切れで、${sideName(s)}の負け` }); } }, 200); }
  function times() { if (!g.left) return; const f = x => { const n = Math.ceil(x); return per ? `${n}秒` : `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`; }; clock.replaceChildren(...[0, 1].map(s => h('b', { class: (s === st.turn && !res ? 'on' : '') + (g.left[s] < (per ? 10 : 30) ? ' low' : '') }, h('i', { class: 'mk' + (s ? ' w' : '') }), f(g.left[s])))); }
  let mood = '', said = -99, hush = 0;
  // the opponent's face and an occasional word. Only about things everybody can see, never a hint about the position.
  function look(m) { if (foe && m !== mood) { mood = m; face.replaceChildren(chara(foe.id, m)); } }
  function speak(i, always) { if (!foe || g.explain || S.set.talk === false || (!always && (g.moves.length - said < 7 || Math.random() < .35))) return; said = g.moves.length; clearTimeout(hush); talk.className = 'tk'; talk.replaceChildren(h('div.say', chara(foe.id, [1, 3].includes(i) ? 'joy' : [2, 4, 5].includes(i) ? 'oops' : 'smile'), h('div.bub', foe.say[i]))); hush = setTimeout(() => talk.classList.add('out'), i ? 4200 : 6000); }
  const big = m => 'RB'.includes((m || ' ').replace('+', '')) && !!m;
  root.append(h('header.top.gt', iconBtn('back', 'もどる', leave), foe && face, h('div.gr', h('h1', g.dojo != null ? '勝ちきり道場' : ai ? foe.name : '二人対戦', ai && h('span.tag', levelName(g.level)), g.hc && g.hc !== 'none' && h('span.tag', HANDICAPS.find(x => x.id === g.hc)?.name)), msg), iconBtn('gear', '対局の設定', settings)), gauge, gbar, bd.el, h('div.side', peek, talk, tools, nav));
  function rebuild() { st = fromSfen(base); keys = [stateKey(st)]; checks = [false]; text = []; foul = false; let prev = null; for (const m of g.moves) { rec(m, prev); prev = m.to; } }
  function rec(m, prev) { const s = st.turn; text.push(notation(st, m, prev)); const n = apply(st, m); if (inCheck(n, s)) foul = true; st = n; keys.push(stateKey(st)); checks.push(inCheck(st, st.turn)); }
  const prevTo = () => g.moves.length ? g.moves[g.moves.length - 1].to : null, eng = () => ({ sfen: base, moves: g.moves, foul, st });
  function judge() {
    if (kingAt(st, st.turn) < 0) return { w: 1 - st.turn, t: `${nameOf(1 - st.turn)}が王を取った！` }; if (kingCapture(st)) return null; const k = keys.at(-1), at = keys.map((x, i) => x === k ? i : -1).filter(i => i >= 0);
    if (at.length >= 4) { const f = fromSfen(base).turn; for (const s of [0, 1]) { let all = true; for (let i = at[0] + 1; i < keys.length; i++) if ((i - 1 + f) % 2 === s && !checks[i]) all = false; if (all) return { w: 1 - s, t: `連続王手の千日手で、${nameOf(s)}の反則負け` }; } return { w: -1, t: '千日手で引き分け' }; } if (g.moves.length >= 500) return { w: -1, t: '500手で引き分け' }; return null;
  }
  function draw(anim) {
    if (!anim) { bd.o.can = s => !res && !busy && (!ai || s === me); const l = g.moves.at(-1); bd.show(st, l ? (l.drop ? [l.to] : [l.from, l.to]) : []); }
    look(res ? (res.w === me ? 'oops' : res.w < 0 ? 'smile' : 'joy') : busy && st.turn !== me ? 'think' : ai && checks.at(-1) && st.turn !== me ? 'oops' : 'smile'); const chk = checks.at(-1) && S.set.check; msg.className = 'msg' + (chk && !res ? ' chk' : ''); msg.replaceChildren(...(res ? [h('b', res.t)] : [h('b', busy && ai ? '考え中…' : ai ? 'あなたの番' : `${sideName(st.turn)}の番`), g.left ? clock : h('span', `${g.moves.length + 1}手目`), chk && h('em', '王手！')].filter(Boolean))); times();
    tools.replaceChildren(...(res ? [T('redo', 'もう一局', again), T('log', '振り返り', () => go('review-' + res.id)), T('flip', '反転', flip), T('close', '終わる', () => back('play'))] : [T('undo', '待った', undo, !g.moves.length), ai && T('eye', 'ナビ', navi, busy), T('bulb', stage ? 'もっとヒント' : 'ヒント', hint, busy), ai && g.explain && T('ask', 'ためす', tryOn, busy), !ai && T('flip', '反転', flip), T('flag', '参りました', resign)].filter(Boolean)));
  }
  const T = (ic, t, f, off) => h('button', { type: 'button', onclick: f, disabled: !!off }, icon(ic), t);
  function store() { g.at = Date.now(); save(); }
  function flip() { g.flip = !g.flip; stage = 0; bd.setFlip(g.flip); draw(true); store(); }

  async function mine(m) {
    if (trial) return tryMove(m);
    if (g.guard && ai) { const w = guardText(st, m); if (w) { bd.stop(); const y = await sheet({ title: 'ちょっと待って！', body: () => h('div', h('div.say', ippo('oops'), h('div.bub', rich(w))), h('p.sub.small', `${notation(st, m, prevTo())} を指すと、こうなりそうだよ。`)), actions: [['このまま指す', 1, 'sub'], ['考え直す', 0, 'pri']] }); if (!y) { bd.show(st, bd.lastSq); return; } } }
    await put(m); }
  async function put(m) {
    const my = ++tok, before = st, prev = prevTo(), u = toUsi(m), ply = g.moves.length, who = st.turn; stage = 0; shutNav(); bd.clear(); if (g.explain && who === me) { peek.replaceChildren(); info.adv = null; }
    rec(m, prev); g.moves.push(m); if (per && g.left) g.left = [per, per]; store(); busy = true; draw(true); if (!await bd.play(m, st) || my !== tok || !alive) return; busy = false; const r = judge(); if (r) return finish(r);
    if (ai && who === me && !g.guide) { const c = castleOf(st, me), L = g.cst ||= []; if (c && !L.includes(c[1])) { L.push(c[1]); toast(`${c[1]}が完成！`); } }
    if (ai && st.turn !== me) { const c = before.board[m.to]; if (c && big(c.t)) speak(4); else if (checks.at(-1)) speak(5); else if (said < g.moves.length - 1) talk.replaceChildren(); guide(); return think(before, m, prev, ply); } if (g.autoflip && !ai) { await wait(250); if (my !== tok) return; g.flip = st.turn === 1; bd.setFlip(g.flip); } draw(); if (!ai) score(); }
  async function think(before, m, prev, ply) {
    const my = tok; busy = true; draw(); const offs = E.onState(s => { if (s === 'loading') msg.replaceChildren(h('b', 'AIを準備中…')); else if (s === 'ready' && busy) draw(true); });
    try {
      if (m && g.explain) { const a = views[ply], b = await A.view(st); if (my !== tok) return; if (a && b) { info.me = { before, m, prev, ply, after: st, a, b, k: A.gradeAt(before, toUsi(m), ply, a, b), t: text.at(-1) }; showPeek(); } }
      const t0 = Date.now(), at = st, P = prevTo(), n = g.moves.length; let mv; const kc = kingCapture(st), all = legalMoves(st);
      if (kc) mv = kc; else if (!all.length) { const l = legalMoves(st, false, true); mv = l[Math.random() * l.length | 0]; }   // mated: play on without saying so
      else { let u, r; if (g.level > 20) { if (n < 6) r = await E.level(eng(), 20); else { const v = await E.go(eng(), { ms: (g.sec || 10) * 1000 }, x => { if (my === tok) msg.replaceChildren(h('b', '考え中…'), h('span', `${x.d}手先まで読んでいます`)); }); r = v && v.pv[0] ? { m: v.pv[0].m[0] } : null; } } else { r = await book(all, n); if (!r && my === tok) r = await E.level(eng(), g.level); } if (my !== tok) return; info.book = r && r.book; u = r && r.m; info.rnd = r && r.rnd; mv = all.find(x => toUsi(x) === u) || all[Math.random() * all.length | 0]; }
      await wait(Math.max(0, 420 - (Date.now() - t0))); if (my !== tok || !alive) return; const my2 = ++tok, bv = g.explain ? (memoView(at)) : null; rec(mv, P); g.moves.push(mv); store(); draw(true); if (!await bd.play(mv, st) || my2 !== tok || !alive) return; busy = false; const r = judge(); if (r) return finish(r); const cp = at.board[mv.to]; if (cp && big(cp.t)) speak(3); draw(); guide(); if (g.explain) teach(at, mv, P, n, bv, info.rnd, info.book); else { score(); if (g.level > 20 && !g.rest) ponder(); }
    } catch (e) { if (my !== tok || !alive || e instanceof E.Cancelled) return; busy = false; draw(); if (await ask('AIが動きませんでした', String(e.message || e), 'もう一度ためす', 'とじる')) think(); } finally { offs(); }
  }
  // the hardest opponent also reads while the player is thinking, in short slices so that the move is never kept waiting
  async function ponder() { const my = tok, t0 = Date.now(); while (my === tok && alive && !res && !busy && !g.rest && !document.hidden && Date.now() - t0 < 45000) try { await E.go(eng(), { ms: 800 }); } catch { return; } }
  // up to level 16 the AI builds a real opening instead of wandering about, as long as the step is not a blunder
  async function book(all, n) {
    const L = g.level; if (L < 2 || L > 16 || n >= 40 || g.base || (g.hc || 'none') !== 'none' || inCheck(st, st.turn) || Math.random() > (L < 4 ? .55 : .9)) return null; const at = st, me2 = st.turn; if (!g.plan && n < 3 && !g.foe) return null;
    if (!g.plan || (g.plan !== 'fune' && n < 12 && !g.foe && pickPlan(st, me2, '') === 'fune')) { g.plan = pickPlan(st, me2, g.foe); store(); } const o = opening(g.plan), my = tok; let base = null, tried = 0;
    for (const x of progress(o, st, me2).filter(q => !q.done && !q.off).sort((p, q) => !!q.free - !!p.free)) { const m = all.find(q => toUsi(q) === x.u); if (!m || tried++ > 4) continue; if (guardText(at, m)) continue;
      if (L >= 4) { base ||= await E.look(at, 9000 + 2500 * L, 1); if (my !== tok || !base) return null; const v = await E.look(apply(at, m), 6000 + 1500 * L, 1); if (my !== tok) return null; if (!v || v.king || base.s + v.s > (x.x.book ? 330 : x.free ? 110 : 60 + 420 / L)) continue; }
      return { m: x.u, book: { name: o.name, why: x.why } }; } return null;
  }
  let lastView = null; const memoView = s => lastView && lastView.k === toSfen(s) ? lastView.v : null;
  // practice mode: explain the opponent's move and prepare advice
  async function teach(before, m, prev, ply, a, rnd, bk) {
    const my = tok, now = st; info.foe = { before, m, prev, ply, after: st, t: text.at(-1), rnd, bk, b: null }; showPeek(true);
    try { a ||= kingCapture(before) || !legalMoves(before).length ? null : await A.view(before); if (my !== tok) return; const b = await A.view(st); if (my !== tok) return; views[g.moves.length] = b; Object.assign(info.foe, { a, b, k: A.gradeAt(before, toUsi(m), ply, a, b) }); showPeek(); bar(b && b.s, st.turn); const ad = kingCapture(st) ? null : await A.advise(st, prevTo(), g.moves.length, g.guide); if (my !== tok || now !== st) return; info.adv = ad; showPeek(); } catch (e) { if (!(e instanceof E.Cancelled)) console.error(e); } }
  async function score() { if (!g.gauge && !g.explain) return; const my = tok; try { const v = await A.view(st, 90000, 1); if (my === tok && v) { bar(v.s, st.turn); if (g.explain) views[g.moves.length] ||= await A.view(st); } } catch {} }
  function bar(s, side) { gauge.hidden = !g.gauge; if (s == null || !g.gauge) return; const v = A.wr(s), p = Math.round((side === (ai ? me : 0) ? v : 1 - v) * 100); gauge.children[0].style.width = p + '%'; gauge.children[1].textContent = `${ai ? 'あなた' : '先手'}の勝ちやすさ ${p}%`; }
  // opening guide: the next useful step of the chosen plan that is safe right now
  let tip = null;
  async function guide() {
    const o = ai && g.guide && opening(g.guide); gbar.hidden = !o || !!res; root.classList.toggle('hasg', !gbar.hidden); if (!o || res) return; const list = progress(o, st, me), cnt = list.filter(x => !x.free), n = cnt.filter(x => x.done).length, full = n === cnt.length, my = tok, at = st; tip = root.tip = null;
    const show = (t, k, act) => gbar.replaceChildren(...[h('button', { type: 'button', class: 'gt1 ' + (k || ''), onclick: () => plan(o, list, n) }, h('i.gp', { style: `--p:${n / cnt.length * 100}%` }, h('b', full ? icon('check') : `${n}/${cnt.length}`)), h('span', h('small', o.name), h('b', t))), act].filter(Boolean));
    if (st.turn !== me || busy) { show(gbar.querySelector('.gt1 span b')?.textContent || '形を作っていこう', 'w'); return; }
    if (full) { if (g.gdone) { show('形は完成！ 次のねらいを見る', 'ok'); return; } g.gdone = true; store(); toast(`${o.name}の形が完成！`); show('形は完成！ 次のねらいを見る', 'ok'); return; }
    if (g.gdone) { show('次のねらいを見る', 'ok'); return; }
    show('次の目標を考え中…', 'w'); try {
      const a = await A.view(st); if (my !== tok || !alive || !a) return; const all = legalMoves(st), chk = inCheck(st, me); if (!chk) for (const x of list.filter(q => !q.done && !q.off).sort((p, q) => !!q.free - !!p.free).slice(0, 6)) {
        const m = all.find(q => toUsi(q) === x.u); if (!m || guardText(st, m)) continue; const v = await A.view(apply(st, m), 60000, 1); if (my !== tok || !alive) return; if (!v || v.king) continue; const loss = a.s + v.s; if (loss > (x.x.book ? 340 : x.free ? 120 : 190) || v.s > 31000) continue; tip = { m, x }; root.tip = m;
        show(x.why, '', h('button', { type: 'button', class: 'gt2', onclick: () => { bd.clear(); bd.hintMove(m, 'gold'); } }, '矢印')); return; }
      const best = all.find(q => toUsi(q) === a.pv[0]), win = best && !chk && a.s > 250 && (at.board[best.to] || best.promote); show(chk ? 'まず王手を防ごう！' : win ? 'チャンス！ 形作りより得な手がある' : 'いまは相手の動きに対応しよう', win ? 'win' : 'warn', h('button', { type: 'button', class: 'gt2', onclick: hint }, 'ヒント'));
    } catch (e) { if (!(e instanceof E.Cancelled)) console.error(e); } }
  function plan(o, list, n) { const full = g.gdone || list.every(x => x.free || x.done); sheet({ title: full ? `${o.name}：次のねらい` : `${o.name}の作り方`, body: full ? h('div', h('p.small.sub', '例の局面で説明するよ。' + (me ? '（先手の例。後手番では左右が反対になるよ）' : '') + '相手の形によって、うまくいくかは変わるので、ヒントも見ながらためしてね。'), aims(o)) : h('div', h('div.goal.big', mini(setup(o.goal), [], false)), h('p.ctr.small.sub', me ? 'めざす形（後手番では左右が反対になるよ）' : 'めざす形'), h('ol.steps', list.filter(x => !x.free).map(x => h('li', { class: x.done ? 'd' : tip && tip.x === x ? 'n' : '' }, icon(x.done ? 'check' : 'next'), h('span', x.why)))), h('p.small.sub', '順番は前後しても大丈夫。相手が攻めてきたら、受けを先にしよう。')), actions: [['ガイドを消す', 'off', 'sub'], ['とじる', 0, 'pri']] }).then(v => { if (v === 'off') { g.guide = null; store(); guide(); } }); }
  function showPeek(wait) {
    root.classList.toggle('noex', !g.explain); if (!g.explain) { peek.replaceChildren(); return; } const f = info.foe, m = info.me, one = f && (f.k === 'awful' ? '大チャンス！ 相手が大きなミスをしたよ。どう指す？ 考えてからタップ。' : f.k === 'bad' ? 'チャンス！ この手には弱点があるよ。どこかな？ 考えてからタップ。' : A.facts(f.before, f.m, f.after, f.prev, false, f.ply)[0].replace(/\*\*/g, ''));   // the answer itself stays hidden until it is asked for
    peek.replaceChildren(...[f && h('button', { type: 'button', class: 'pk', onclick: () => detail(f, 'foe') }, badge(f.k), h('span', h('b', `相手 ${f.t}`), h('small', one))),
      m && h('button', { type: 'button', class: 'pp', onclick: () => detail(m, 'me'), 'aria-label': `あなたの手 ${m.t}` }, badge(m.k), h('small', 'あなた')), f && !res && h('button', { type: 'button', class: 'pp adv', disabled: !info.adv, onclick: () => info.adv && advice(info.adv) }, h('i', { class: 'gd ' + (info.adv ? 'best' : 'w') }, icon('bulb')), h('small', info.adv ? 'おすすめ' : '読み中…'))].filter(Boolean));
  }
  const detail = (o, who, trial) => moveCard(o, who, !!g.flip, trial);
  const advice = a => adviceCard(a, st, !!g.flip).then(v => { if (v) { bd.clear(); bd.hintMove(a.best.m, 'gold'); } });
  // thinking guide: the three things to look at before a move, one at a time, the reader first
  let navi0 = 0; const shutNav = () => { navi0++; trial = false; root.classList.remove('navon'); if (!nav.hidden) { nav.hidden = true; tools.hidden = false; bd.clear(); } };
  const top = (t, n = 'ナビ') => h('div.row', h('small', t), h('div.sp'), iconBtn('close', n + 'をとじる', shutNav));
  // "ためす": a move is tried on the board and explained like a real one, then taken back
  let trial = false;
  function tryOn() { if (busy || res) return; navi0++; stage = 0; trial = true; bd.unselect(); bd.clear(); talk.replaceChildren(); tools.hidden = true; nav.hidden = false; root.classList.add('navon'); nav.replaceChildren(top('ためす', 'ためす'), h('b', 'その手、いい手かな？'), h('p.small.sub', '気になる手を、盤の上で指してみて。本当に指したことにはならないから、何回ためしてもOK。')); }
  async function tryMove(m) {
    const my = tok, at = st, was = bd.lastSq, prev = prevTo(), ply = g.moves.length, nx = apply(st, m), t = notation(st, m, prev); busy = true; g.help = (g.help || 0) + 1; bd.clear(); nav.replaceChildren(top('ためす', 'ためす'), h('b', `${t} を、しらべ中…`)); await bd.play(m, nx); let o = null;
    try { await E.start(); const a = views[ply] || await A.view(at), b = await A.view(nx); if (a && b) o = { before: at, m, prev, ply, after: nx, a, b, k: A.gradeAt(at, toUsi(m), ply, a, b), t }; } catch (e) { if (!(e instanceof E.Cancelled)) console.error(e); }
    if (my !== tok || !alive) return; busy = false; const v = o ? await detail(o, 'me', 'game') : 0; if (my !== tok || !alive) return; bd.show(at, was); if (v === 'go') { shutNav(); return mine(m); } if (v === 'more') tryOn(); else shutNav();
  }
  async function navi() {
    if (busy || res) return; const my = tok, me1 = ++navi0; bd.unselect(); bd.clear(); talk.replaceChildren(); tools.hidden = true; nav.hidden = false; root.classList.add('navon'); const at = st, N = i => `${sqName(i)}の**${LONG[at.board[i].t]}**`;
    nav.replaceChildren(top('ナビ'), h('b', 'いっしょに見てみよう…')); let q; try { await E.start(); q = await A.survey(at, g.moves.length); } catch (e) { if (!(e instanceof E.Cancelled)) console.error(e); if (me1 === navi0) shutNav(); return; } if (my !== tok || me1 !== navi0 || !alive) return; g.help = (g.help || 0) + 1;
    const th = q.threat, S1 = q.chk ? ['王手されている！ どうやって防ぐ？', '防ぎ方は3つ。**逃げる・王手した駒を取る・間に駒を入れる**。いちばん得なものをえらぼう。', () => {}]
      : ['相手は次に、何をしたい？', !th ? 'いまは、きびしいねらいはなさそう。' : th.mate ? `${th.t}から、**玉を詰ますねらい**。守りを最優先に考えよう！` : th.cap ? `${th.t}と、${LONG[th.cap]}を${th.hit ? '**タダで**' : ''}取ってくるねらい。` : th.pro ? `${th.t}と、**成りこんでくる**ねらい。` : th.sharp ? `いやなのは${th.t}。${th.why.split('。')[0]}。` : `すぐにこまるねらいはなさそう。相手は${th.t}と指したいみたい。`, () => th && bd.arrows([[th.m.drop ? null : th.m.from, th.m.to, 'red']])];
    const S2 = ['取れる駒は？ 取ったら得？', q.free.length ? q.free.slice(0, 2).map(x => `${N(x.i)}が${x.free ? '**タダで**取れる' : '取ると得になる'}。`).join('\n') : '得になる取り方は、いまはなさそう。取る前に確かめたのが、えらい！', () => bd.mark(q.free.map(x => [x.i, 'ok']))], S3 = ['ねらわれている、自分の駒は？', q.hot.length ? q.hot.slice(0, 2).map(x => `${N(x.i)}があぶない。`).join('\n') + '守る・逃げる・もっと大きいところを攻める、のどれかを考えよう。' : 'だいじょうぶ。取られて損する駒はないよ。', () => bd.mark(q.hot.map(x => [x.i, 'ng']))];
    const S4 = ['王手・両取り・成りこみのチャンスは？', { king: 'ありそう！ 相手の玉のまわりを、よーく見て。', fork: '**両取り**の手がかくれているよ。1手で2つの駒をねらえる場所は？', check: '**王手**で攻める、いい手があるよ。', pro: '**成りこめる**ところがあるよ。敵陣をよく見て。', cap: 'さっきの「取れる駒」の中に、大きなチャンスがあるよ。', some: '王手や両取りではないけれど、いい手がかくれているよ。' }[q.chance] || 'いまは、はっきりしたチャンスはなさそう。', () => {}];
    const gain = q.free[0] ? q.free[0].v : 0, loss = Math.max(q.hot[0] ? q.hot[0].v : 0, th && th.pro ? 3 : 0), end = q.chk ? 'まずは王手を防ごう。ほかのことは、そのあと！' : th && th.mate ? '自分の玉があぶない。**守る**か、**王手で攻めつづける**か、の場面だよ。' : gain >= 3 && gain >= loss ? `チャンス！ ${N(q.free[0].i)}を取るのが有力。取ったあと、何を取り返されるかも見てから指そう。` : q.chance && loss < 6 ? '**攻めのチャンス**がありそう。見つからなかったら「ヒント」を使ってみてね。' : loss >= 3 ? (q.hot[0] ? `いちばん急ぐのは、${N(q.hot[0].i)}を助けること。` : '成りこまれないように、**受ける手**を考えよう。') : g.guide && !g.gdone && !gbar.hidden ? 'いそぐ用事はなさそう。上の「序盤ガイド」の、次の目標を進めよう。' : 'いそぐ用事はなさそう。**玉を固める**か、**まだ動いていない駒を使う**手をさがそう。';
    const ST = q.chk ? [S1] : [S1, S2, S3, S4], ask1 = k => { bd.clear(); if (k >= ST.length) { nav.replaceChildren(top('ナビ　まとめ'), rich(end, 'p'), h('div.row', btn('もう一度見る', () => ask1(0), 'gr sub'), btn('自分で指す', shutNav, 'gr pri'))); return; } const [t, a, show] = ST[k]; nav.replaceChildren(top(`ナビ　${k + 1}／${ST.length}`), h('b', t), h('p.small.sub', '盤をよく見て、考えてからタップ'), h('div.row', btn('答え合わせ', () => { bd.clear(); show(); nav.replaceChildren(top(`ナビ　${k + 1}／${ST.length}`), h('b', t), rich(a, 'p'), h('div.row', btn(k + 1 < ST.length ? '次のポイントへ' : 'まとめ', () => ask1(k + 1), 'gr pri'))); }, 'gr gold'))); }; ask1(0);
  }
  async function hint() {
    if (busy || res) return; const my = tok; msg.replaceChildren(h('b', 'ヒントを考え中…')); try { const a = info.adv && info.foe && info.foe.after === st ? info.adv : await A.advise(st, prevTo(), g.moves.length, g.guide); if (my !== tok) return; draw(true); if (!a) { toast('この局面のヒントはありません'); return; } if (!stage) g.help = (g.help || 0) + 1; stage++; bd.clear();
      if (stage === 1) { if (a.best.m.drop) { bd.unselect(); bd.hintMove(a.best.m, 'gold'); bd.over.replaceChildren(); toast(`持ち駒の${LONG[a.best.m.drop]}に注目！`); } else { bd.mark([[a.best.m.from, 'hi']]); toast(`${LONG[st.board[a.best.m.from].t]}に注目！`); } draw(true); } else if (stage === 2) { bd.hintMove(a.best.m, 'gold'); toast(a.best.t); draw(true); } else { stage = 0; draw(true); advice(a); } } catch (e) { if (!(e instanceof E.Cancelled)) { console.error(e); draw(); } } }
  function undo() { if (!g.moves.length) return; shutNav(); g.help = (g.help || 0) + 1; tok++; E.cancel(); bd.stop(); busy = false; res = null; stage = 0; g.moves.pop(); rebuild(); if (ai) while (g.moves.length && st.turn !== me) { g.moves.pop(); rebuild(); } Object.assign(info, { me: null, foe: null, adv: null }); peek.replaceChildren(); store(); draw(); guide(); if (ai && st.turn !== me) think(); else if (g.explain) warm(); }
  async function resign() { const s = ai ? me : st.turn; if (await ask('参りました？', `${ai ? 'この対局を終わりにします。負けた対局ほど、振り返ると強くなれるよ。' : `${sideName(s)}の負けになります。`}`, '参りました', 'まだ指す', 'red')) { tok++; E.cancel(); bd.stop(); busy = false; finish({ w: 1 - s, t: `${nameOf(s)}が「参りました」` }); } }
  async function leave() { tok++; E.cancel(); if (!res) store(); back('play'); }
  function finish(r) {
    shutNav(); busy = false; res = r; const id = Date.now().toString(36); r.id = id; const win = ai ? (r.w === me ? 1 : r.w < 0 ? 0 : -1) : null; S.games.unshift({ id, at: Date.now(), mode: g.mode, level: g.level, sec: g.sec, hc: g.hc || 'none', base: g.base, human: g.human, moves: g.moves.map(toUsi), win, w: r.w, end: r.t }); if (S.games.length > 200) S.games.length = 200; S.game = null; let up = null;
    if (ai && g.level > 20 && g.moves.length >= 16 && win) { const o = S.lv[21] ||= { w: 0, l: 0, s: 0 }; if (win === 1) o.w++; else o.l++; } talk.replaceChildren();
    if (g.moves.length >= 16) { gain(win === 1 ? 25 : 12, 'g'); if (ai && g.level <= 20 && (g.hc || 'none') === 'none' && !g.base) rated(g.level, win, g.help > 2); if (ai && g.level <= 20) { const o = S.lv[g.level] ||= { w: 0, l: 0, s: 0 }; if (win === 1) { o.w++; o.s = Math.max(1, o.s + 1); if (g.level >= S.reco && g.level < 20 && g.hc === 'none' && !g.base) { S.reco = g.level + 1; up = S.reco; } } else if (win === -1) { o.l++; o.s = Math.min(-1, o.s - 1); if (o.s <= -3 && g.level <= S.reco && S.reco > 1) { S.reco = Math.max(1, g.level - 1); up = -S.reco; } } } }
    if (win === 1 && g.dojo != null) { (S.dojo ||= {})[g.dojo] = 1; gain(15, 'g'); }
    save(true); draw(); guide(); gauge.hidden = true; const many = g.moves.length >= 10, stp = h('div.stp'); if (ai && many) collect(S.games[0], me, base, stp).catch(e => { if (!(e instanceof E.Cancelled)) console.error(e); });
    const ad = ai && g.level > 20 && many && !adSeen && adReady(), acts = [...(many ? [['振り返りを見る', 'r', 'pri']] : []), [g.dojo != null ? 'もう一回やる' : 'もう一局', 'a', 'sub'], g.dojo != null ? ['道場にもどる', 'j', 'sub'] : ['盤を見る', 0, 'sub']]; if (ad) adSeen = true;
    sheet({ title: win === 1 ? 'あなたの勝ち！' : win === -1 ? '負けちゃった…' : win === 0 ? '引き分け' : `${sideName(r.w)}の勝ち`, body: () => h('div', foe && win && h('div.say.foe', chara(foe.id, win === 1 ? 'oops' : 'joy'), h('div.bub', h('small', foe.name), foe.say[win === 1 ? 2 : 1])), h('div.say', ippo(win === -1 ? 'oops' : 'joy', win === 1), h('div.bub', rich(`${r.t}${r.t.endsWith('！') ? ' ' : '。'}${g.moves.length}手の対局でした。\n` + (g.dojo != null ? (win === 1 ? '有利をしっかり勝ちにつなげたね！ これができると、本番でも逆転されにくくなるよ。' : '勝ちきるのは、むずかしいよね。あわてず「取られない・詰まされない」を確認しながら、もう一回やってみよう。') : win === 1 ? (up > 0 ? `次は**Lv.${up}**に挑戦してみよう！` : 'すばらしい！ この調子でいこう。') : win === -1 ? (up < 0 ? `少しむずかしかったかな。**Lv.${-up}**で自信をつけよう。` : '負けた対局は宝物。どこで差がついたか、いっしょに見てみよう。') : 'おつかれさま！')))), stp, ad ? h('p.sub.small', 'このあと、広告が1回だけ出ます。') : many && h('p.sub.small', '「振り返り」では、大事な場面を選んで、もっと良い手と理由を説明するよ。')), wide: true, dismiss: !ad, actions: ad ? [['つぎへ', 1, 'pri']] : acts }).then(async v => {
      if (ad && alive) { await adShow(); v = alive ? await sheet({ title: 'このあと、どうする？', wide: true, actions: acts }) : null; }   // the one advertisement: after the result, before the choices
      if (!alive) return; if (v === 'j') back('dojo'); if (v === 'r') go('review-' + id); if (v === 'a') again(); });
  }
  function again() { const { mode, level, sec, human, hc, base: b0, dojo, foe, guide: gu, explain, guard, danger, gauge: gg, autoflip, clk } = g; S.game = { clk, mode, level, sec, human, hc, base: b0, dojo, foe, guide: gu, explain, guard, danger, gauge: gg, autoflip, flip: ai && human === 1, moves: [], at: Date.now() }; save(true); back('game'); }
  function settings() { const tg = (k, t, d) => h('button', { type: 'button', class: 'tog' + (g[k] ? ' on' : ''), role: 'switch', 'aria-checked': String(!!g[k]), onclick: e => { g[k] = !g[k]; const c = e.currentTarget; c.classList.toggle('on', g[k]); c.setAttribute('aria-checked', String(g[k])); if (['explain', 'guard', 'danger', 'gauge'].includes(k)) S.set[k] = g[k]; bd.o.danger = !!g.danger; if (k === 'explain') { root.classList.toggle('noex', !g[k]); if (g[k]) warm(); else peek.replaceChildren(); if (!res) draw(true); } if (k === 'gauge') { gauge.hidden = !g[k]; score(); } if (k === 'danger') { bd.clear(); if (!busy) bd.show(st, bd.lastSq); } store(); } }, h('span', t, h('small', d)), h('i'));
    sheet({ title: '対局の設定', body: h('div', ai && tg('explain', '解説つき（練習モード）', '1手ごとに、良い手・悪い手の理由を表示'), ai && tg('guard', 'うっかり防止', '大事な駒が取られそうな手を指す前に教える'), tg('danger', 'あぶない所を赤で表示', '取られそうな自分の駒に赤い点。動かす先も、駒を損するマスは赤くなる'), tg('gauge', '勝ちやすさのバー', 'いまの形勢を%で表示'), ai && h('button', { type: 'button', class: 'tog' + (S.set.talk !== false ? ' on' : ''), role: 'switch', 'aria-checked': String(S.set.talk !== false), onclick: e => { S.set.talk = S.set.talk === false; save(); e.currentTarget.classList.toggle('on', S.set.talk); e.currentTarget.setAttribute('aria-checked', String(S.set.talk)); if (!S.set.talk) talk.replaceChildren(); } }, h('span', '相手のひとこと', h('small', '対局中に、相手がときどきしゃべる（解説つきのときは出ない）')), h('i')), !ai && tg('autoflip', '1手ごとに盤を回す', 'スマホを渡しながら指すとき'), ai && g.level > 20 && tg('rest', 'あなたの番では、AIを休ませる', '電池の節約になる。AIは少し弱くなる'), ai && h('button.btn.s.w.mt', { type: 'button', onclick: flip }, '盤の向きを反対にする'), h('div.kf', h('h3', '棋譜'), h('p.small', text.length ? text.map((t, i) => `${i + 1}.${t}`).join('　') : 'まだ指していません'))), actions: [['とじる', 1, 'pri']] }); }
  async function warm() { if (!ai || !g.explain || st.turn !== me || res) return; const my = tok; try { views[g.moves.length] = await A.view(st); if (my === tok) { bar(views[g.moves.length]?.s, st.turn); } } catch {} }
  root.classList.toggle('noex', !g.explain); rebuild(); draw(); bar(null); if (g.old) { delete g.old; store(); } if (ai && st.turn !== me) { guide(); think(); } else { if (ai) E.start().then(() => { guide(); warm(); }).catch(() => {}); score(); }
  if (!(S.tips ||= {}).game && !g.moves.length) { S.tips.game = 1; save(); barSheet('下のボタンが、助けてくれるよ', [['undo', '待った', '指した手を、もどせる'], ai && ['eye', 'ナビ', '見るポイントを、順に教える'], ['bulb', 'ヒント', '押すたびに、くわしくなる'], ai && g.explain && ['ask', 'ためす', '指す前に、良い手か聞ける'], !ai && ['flip', '反転', '盤の向きを入れかえる'], ['flag', '参りました', 'いつでも終われる']], tools,
    h('p.small', rich((S.tips.touch ? '' : '駒をタップして、**光ったマス**をタップ。指でつまんで動かしてもOK。\n') + (!ai ? '' : g.explain ? '1手ごとに、良い・悪いの理由が出るよ。**点線の言葉**は、タップで意味がわかる。' : '右上の設定で**解説つき**にすると、1手ごとに、良い・悪いの理由が出るよ。')))); }
  if (ai && !g.moves.length && !g.base && !document.querySelector('.veil')) { const q = quest(); if (!q.ok && !q.told) { q.told = 1; save(); setTimeout(() => alive && toast('今日のチャレンジ：' + questText(q).replace(/\*\*/g, '').replace('対局で、', '')), 900); } }   // once a day
  if (!g.moves.length) speak(0, true); return () => { alive = false; tok++; clearTimeout(hush); clearInterval(beat); E.cancel(); bd.destroy(); if (!res) save(true); };
}
