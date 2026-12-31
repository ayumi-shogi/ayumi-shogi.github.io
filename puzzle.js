// Solving one problem after another; also the timed rush.
import { h, btn, iconBtn, icon, rich, ask, wait, pick, today, sheet, cheer } from './ui.js';
import { S, save, gain, srsAdd, srsDone, srsDue } from './store.js';
import { Board } from './board.js';
import { ippo } from './mascot.js';
import { fromSfen, setup, apply, legalMoves, inCheck, isMate, toUsi, fromUsi, notation, toSfen, kingAt } from './rules.js';
import { forces, bestReply, mates1 } from './tsume.js';
import { MATE, OLD, BRINK, TACT } from './puzzles.js';
import { SETS, nextIn, dailyId } from './quiz.js';
import * as A from './analysis.js';
import * as E from './engine.js';
import { player, moveCard, paint } from './cards.js';
import { lessonById } from './course.js';
import { place, okMoves } from './lesson.js';
import { gloss } from './words.js';
import { PATTERNS as MATED, PNAME } from './patterns.js';
import { TRICK, TRICKS } from './tricks.js';
import { TESUJI } from './zukan.js';
import { GUARD } from './guards.js';
import { send, pics, site } from './share.js';
import { go, back } from './app.js';
const board = b => b.includes('/') ? fromSfen(b) : setup(...b.split('|').map(s => s.trim()));
const PATTERNS = { ...MATED, ...TRICKS }, tname = id => PNAME[id] || (TESUJI.find(x => x.id === id) || {}).name;
// id -> problem
export function problem(id) {
  const [k, i] = id.split('-');
  if (k === 'l') {   // a step missed in a lesson
    const [lid, n] = i.split('_'), L = lessonById(lid), s = L && L.steps[n]; if (!s || !s.b) return null; const st = place(s.b, s.turn), base = { id, st, rate: 0, t: `「${L.title}」から`, own: true };
    if (s.t === 'mate') return { ...base, kind: 'mate', n: s.n || 1 }; const f = okMoves(s, st), ok = legalMoves(st).filter(f).map(toUsi); return ok.length ? { ...base, kind: 'move', ok, why: s.why, q: s.q, hint: s.hint } : null;
  }
  if (k === 'm1' || k === 'm3' || k === 'm5') { const p = MATE[k[1]][i]; return p && { id, kind: 'mate', n: +k[1], st: fromSfen(p[0]), sol: p[1].split(' '), rate: p[2], t: `${k[1]}手詰` }; }
  if (k === 'o1' || k === 'o3') { const p = OLD[k[1]][i]; return p && { id, kind: 'mate', n: +k[1], st: fromSfen(p), rate: k === 'o1' ? 450 : 900, t: `${k[1]}手詰（前の版）` }; } if (k === 'b') { const p = BRINK[i]; return p && { id, kind: 'move', st: fromSfen(p[0]), ok: p[1], why: p[2], rate: 900 + i * 6, t: '必至問題', q: '王手ではなく、**どう受けても次に詰む**一手をさがそう。', hint: '逃げ道をふさぐ手、金銀を打つ場所を作る手を考えよう。', brink: true }; }
  if (k === 'd') { const p = GUARD[i], st = p && fromSfen(p[0]); return p && { id, kind: 'move', guard: true, st, th: p[1] ? p[1].split(' ') : null, ok: p[2].split(' '), rate: p[3], why: p[4], t: '守りの一手', q: p[1] ? '相手は、次にあなたの玉を**詰ます**つもり。玉を助ける一手は？' : '王手された！ 受け方をまちがえると**詰まされる**よ。どう受ける？', hint: 'この駒を動かすよ' }; }
  if (k === 'k') { const p = TRICK[i]; return p && { id, kind: 'move', st: fromSfen(p[0]), ok: [p[1]], why: p[4], rate: p[3], t: '手筋', q: '**手筋**をつかって、得をしよう。どんな手がある？', hint: `「${tname(p[2])}」が、使えそうだよ。`, trick: p[2], pv: p[5].split(' ') }; }
  if (k === 't') { const p = TACT[i]; return p && { id, kind: 'move', st: board(p.b), ok: [p.m], why: p.w, hint: p.h, q: p.q, rate: p.r || 900, t: '次の一手', pv: p.pv }; } if (k === 'x') { const o = S.srs.find(x => x.id === id); return o && { id, kind: 'move', st: fromSfen(o.sfen), ok: o.ok, why: o.why, q: o.q, rate: 0, t: '自分の対局から', pv: o.pv, flip: o.flip, own: true }; } return null;
}
const auto = () => { const want = S.rate.r + (Math.random() - .35) * 160; let best = null, bd = 1e9; for (const k of ['m1', 'm3', 'm5', 't', 'k', 'd', 'b']) { const n = SETS[k][2](); for (let i = 0; i < n; i++) { const id = `${k}-${i}`; if (S.solved[id]) continue; const r = k[0] === 'm' ? MATE[k[1]][i][2] : k === 't' ? TACT[i].r || 900 : k === 'd' ? GUARD[i][3] : k === 'k' ? TRICK[i][3] : 900 + i * 6, d = Math.abs(r - want) + Math.random() * 60 + (k === 'b' ? 80 : 0); if (d < bd) { bd = d; best = id; } } } return best || `m1-${Math.random() * MATE[1].length | 0}`; };
export function render(root, arg, name) {
  if (name === 'rush') return rush(root); let mode = arg, id, alive = true, tok = 0, bd = null, count = 0; const seen = new Set();
  if (mode && mode.endsWith('-next')) { const k = mode.split('-')[0]; mode = `${k}-${nextIn(k)}`; history.replaceState(null, '', '#puzzle-' + mode); }
  const choose = () => { if (mode === 'daily') return S.daily === today() && S.dailyId || dailyId(); if (mode === 'auto') return auto(); if (mode === 'srs') { const d = srsDue().filter(x => problem(x.id) && !seen.has(x.id)); return d.length ? d[0].id : null; } if (mode.startsWith('pat_')) { const L = (PATTERNS[mode.slice(4)] || PATTERNS.head).split(' '), r = L.filter(x => !seen.has(x)); return r.find(x => !S.solved[x]) || r[0] || pick(L); } return mode; }, pat = mode.startsWith('pat_');
  const title = h('h1'), body = h('div.les'), foot = h('div.foot'); root.append(h('header.ltop', iconBtn('back', 'もどる', () => back(pat ? (TRICKS[mode.slice(4)] ? 'zukan-tesuji' : 'zukan-tsumi') : 'quiz')), title, h('div.sp'), h('span', { class: 'tag', id: 'pzr' })), body, foot);
  function open(pid) { id = pid; const P = id && problem(id); if (!P) { bd?.destroy(); title.textContent = '復習'; body.replaceChildren(h('div.say', ippo('joy'), h('div.bub', count ? `${count}問の復習、おつかれさま！ 忘れたころに、また出すね。` : 'いま復習する問題はないよ。まちがえた問題や、対局の振り返りで見つけたミスが、ここにたまっていくよ。'))); foot.replaceChildren(btn('問題にもどる', () => back('quiz'), 'pri w')); return; }
    if (pat) P.hint = ''; seen.add(id); tok++; bd?.destroy(); const [k, i] = id.split('-'); let st = P.st, left = P.n || 1, tries = 0, clean = true, over = false, last = null; title.textContent = mode === 'daily' ? '今日の一問' : pat ? tname(mode.slice(4)) + (P.n ? `（${P.n}手詰）` : '') : `${P.t}${P.own ? '' : ` ${+i + 1}`}`; root.querySelector('#pzr').textContent = P.rate ? `むずかしさ ${P.rate < 420 ? '★' : P.rate < 800 ? '★★' : P.rate < 1000 ? '★★★' : P.rate < 1300 ? '★★★★' : '★★★★★'}` : '復習';
    const q = h('p.qq', rich(pat && P.trick ? `**${tname(P.trick)}**が決まる場所は、どこ？` : P.q || (P.n === 1 ? '1手で詰ませよう' : `${P.n}手で詰ませよう（王手を続ける）`))), note = h('div.note2'); bd = new Board({ names: P.kind === 'mate' || P.brink ? ['攻め方', '玉方'] : ['自分', '相手'], flip: !!P.flip, can: s => !over && s === P.st.turn, onMove: play }); bd.show(st); body.replaceChildren(q, bd.el, note); idle(); body.parentElement.parentElement.scrollTop = 0;
    const down = () => requestAnimationFrame(() => root.parentElement?.scrollTo({ top: 9999, behavior: 'smooth' }));   // the answer needs room: show the whole board above it
    function idle(t) { foot.className = 'foot'; foot.replaceChildren(...[t && h('p.ctr', t), h('div.tools.in', [['redo', 'やり直す', reset], ['bulb', 'ヒント', hint], ['eye', '答え', answer], ['next', 'とばす', skip]].map(([ic, tx, f]) => h('button', { type: 'button', onclick: f }, icon(ic), tx)))].filter(Boolean)); }
    function reset() { tok++; bd.stop(); st = P.st; left = P.n || 1; last = null; bd.clear(); bd.show(st); note.replaceChildren(); idle(); }
    function fail() { if (clean) { clean = false; if (P.rate) rateUp(P.rate, 0); if (!P.own) srsAdd(id, {}); else srsDone(id, false); } }
    async function play(m) { const my = ++tok, before = st, nx = apply(st, m); if (!await bd.play(m, nx) || my !== tok || !alive) return; bd.busy = true;
      if (P.kind === 'move') { if (P.ok.includes(toUsi(m))) { win(P.why); const F = A.facts(before, m, nx, null, true, 99), v = !P.guard && F.vis.get(F[0]); if (v && !v.b) paint(bd, v, { before, m, after: nx }); return; } fail(); tries++; return P.guard ? refute(before, m, nx, my) : doubt(before, m, nx, my); }
      if (isMate(nx)) { const w = A.whyMate(nx); win(w.t.join('\n'), h('p.key', h('span', h('i'), 'おさえているマス'), w.shut > 0 && h('span', h('i.b'), 'ふさがったマス'))); paint(bd, w.v, { before, m, after: nx }); return; } if (forces(before, m, left)) { const r = bestReply(nx, left - 2), y = apply(nx, r); await wait(280); if (my !== tok || !alive) return; bd.busy = false; if (!await bd.play(r, y) || my !== tok) return; st = y; left -= 2; last = r; idle(`いい手！ あと${left}手で詰み`); return; }
      fail(); tries++; if (!inCheck(nx, 1)) return lose('王手になっていないよ。詰将棋は、王手を続けるのがルール。'); const r = bestReply(nx, Math.max(1, left - 2)); bd.arrows([[r.drop ? null : r.from, r.to, 'red']]); lose(`王手だけど、**${notation(nx, r, m.to, false)}**で助かってしまう。`); }
    async function refute(before, m, nx, my) {
      foot.className = 'foot ng'; foot.replaceChildren(h('p.ctr', 'その手だとどうなるか、しらべ中…')); let L = null; try { L = await E.mate(nx, 150000); } catch {} if (my !== tok || !alive) return;
      if (!L || !L.length) return lose('詰みはすぐには見えないけど、苦しくなるよ。もっといい手がある。'); const r = fromUsi(L[0]), n = L.length; bd.arrows([[r.drop ? null : r.from, r.to, 'red']]);
      lose(n === 1 ? `その手だと、**${notation(nx, r, m.to)}**の1手で詰まされてしまう！` : `その手だと、**${notation(nx, r, m.to)}**から**${n}手で詰まされて**しまう。`, () => sheet({ title: 'こうやって詰まされる', body: player(nx, A.lineOf(nx, L, m.to, before.turn, 15), !!P.flip), actions: [['とじる', 1, 'pri']] })); }
    // a move that is not the answer: what does the other side play, and what does it cost?
    async function doubt(before, m, nx, my) {
      foot.className = 'foot ng'; foot.replaceChildren(h('p.ctr', 'その手だとどうなるか、しらべ中…')); const t = notation(before, m), base = P.brink ? (inCheck(nx, nx.turn) ? '王手だと、逃げられてしまうよ。ここは**王手ではない手**をさがそう。' : 'まだ、受ける手があるよ。') : ''; let a = null, b = null; try { await E.start(); a = await A.view(before, 60000, 1); b = await A.view(nx, 60000, 1); } catch {} if (my !== tok || !alive) return;
      const r = b && !b.king && b.pv.length ? A.named(nx, b.pv[0], m.to) : null, d = a && b ? A.wr(a.s) - A.wr(-b.s) : 0; if (b && b.king) return lose('その手だと、**玉を取られて**しまう！'); if (r) bd.arrows([[r.m.drop ? null : r.m.from, r.m.to, 'red']]);
      const o = a && b && { before, m, prev: null, ply: 99, after: nx, a, b, k: A.gradeAt(before, toUsi(m), 99, a, b), t };
      lose(base ? base + (r ? `たとえば${r.t}（${r.m.drop ? '赤い丸' : '赤い矢印'}）。` : '') : !r ? 'もっといい手があるよ。' : d < .06 ? `${t}も悪くないけど、**もっと得な手**があるよ。` : `${t}だと、**${r.t}**（${r.m.drop ? '赤い丸' : '赤い矢印'}）と指されて、うまくいかない。`, o && !P.brink ? () => moveCard(o, 'me', !!P.flip, true) : null, 'くわしく見る');
    }
    function lose(t, see, label = 'どう詰まされるか見る') { foot.className = 'foot ng'; foot.replaceChildren(h('div.vd', icon('redo'), h('b', 'おしい！')), rich(t, 'p'), typeof see === 'function' && btn(label, see, 'w sub mb'), h('div.row', btn('答えを見る', answer, 'gr sub'), btn('もう一度', reset, 'gr red'))); down(); }
    function win(t, more) { over = true; count++; const first = !S.solved[id]; if (!P.own) { S.solved[id] = Math.max(S.solved[id] || 0, clean ? 2 : 1); } if (clean && P.rate) rateUp(P.rate, 1); if (S.srs.some(x => x.id === id) && clean) srsDone(id, true); if (mode === 'daily' && S.daily !== today()) { S.daily = today(); S.dailyId = id; } const full = gain((first ? 5 : 2) + (mode === 'daily' ? 5 : 0), 'q'); foot.className = 'foot ok'; foot.replaceChildren(h('div.vd', icon('check'), h('b', clean ? '正解！' : '正解！ つぎは一発でいこう')), t && gloss(rich(t, 'p')), more, full && h('p', '今日のメニューを全部クリア！ +30'), h('div.row', pics && !P.own && iconBtn('share', 'この問題を友だちに出す', ask2, 'shb'), P.pv && btn('つづきの手順', () => show(P.pv), 'gr sub'), P.guard && P.th && btn('相手のねらい', threat, 'gr sub'), btn(mode === 'daily' ? 'おわる' : '次の問題', next, 'gr grn')), !S.start && btn('「歩み将棋」をはじめる（無料）', () => go('welcome'), 'w pri mt', 'play')); foot.querySelector('.btn.grn').focus({ preventScroll: true }); down(); }
    const ask2 = () => send({ st: P.st, title: P.n ? `${P.n}手詰、とける？` : P.guard ? 'この玉、守れる？' : `${P.t}、とける？`, sub: P.n ? `持ち駒もつかって、${P.n}手で詰ませよう`.replace(Object.values(P.st.hands[P.st.turn]).some(Boolean) ? '' : '持ち駒もつかって、', '') : (P.q || '').replace(/\*\*/g, ''), names: P.kind === 'mate' || P.brink ? ['攻め方', '玉方'] : ['自分', '相手'], bare: P.kind === 'mate' || P.brink, flip: !!P.flip }, `${P.n ? `${P.n}手詰` : P.t}、とける？\n${site}#puzzle-${id}`, `ayumi-shogi-${id}.png`);
    function show(pv) { const L = A.lineOf(P.st, pv, null, P.st.turn); sheet({ title: '正解の手順', body: player(P.st, L, !!P.flip), actions: [['とじる', 1, 'pri']] }); }
    function hint() { if (over) return; clean = false; const f = P.kind === 'move' ? fromUsi(P.ok[0]) : legalMoves(st).find(x => forces(st, x, left)); if (!f) return; bd.clear(); if (P.guard && !P.told) { P.told = true; const w = P.th ? fromUsi(P.th[0]) : null; if (w) { const y = { ...P.st, turn: 1 - P.st.turn }; bd.arrows([[w.drop ? null : w.from, w.to, 'red']]); idle(`相手のねらいは${notation(y, w)}。ここから詰まされる！ どう防ぐ？`); } else idle('防ぎ方は3つ。逃げる・王手した駒を取る・間に駒を入れる。'); return; } if (P.hinted) { bd.hintMove(f, 'gold'); idle('この手だよ'); } else { P.hinted = true; if (f.drop) { idle(P.hint || `持ち駒の${{ G: '金', S: '銀', N: '桂', L: '香', P: '歩', R: '飛', B: '角' }[f.drop]}を使うよ`); } else { bd.mark([[f.from, 'hi']]); idle(P.hint || '青いわくの駒を動かすよ'); } } }
    function answer() { fail(); over = true; const pv = P.pv || P.sol || (P.kind === 'mate' ? solve(P) : [P.ok[0]]); const L = A.lineOf(P.st, pv, null, P.st.turn, 9); bd.show(P.st); bd.clear(); if (L.rows[0]) bd.hintMove(L.rows[0].m, 'gold'); note.replaceChildren(); foot.className = 'foot'; foot.replaceChildren(h('p', h('b', '答え：'), P.kind === 'mate' ? L.rows.map(r => r.t).join(' → ') : L.rows.slice(0, 3).map(r => r.t).join(' → ') + (L.rows.length > 3 ? ' …' : '')), P.why && gloss(rich(P.why, 'p')), h('div.row', P.guard ? P.th && btn('相手のねらいを見る', threat, 'gr sub') : btn('盤で見る', () => show(pv), 'gr sub'), btn('次の問題', next, 'gr pri'))); }
    function threat() { const y = { ...P.st, turn: 1 - P.st.turn }; sheet({ title: '何もしないと、こうなる', body: player(y, A.lineOf(y, P.th, null, P.st.turn, 15), !!P.flip), actions: [['とじる', 1, 'pri']] }); }
    function skip() { next(); } }
  function next() { if (mode === 'daily') return back('quiz'); if (mode === 'auto') return open(auto()); if (mode === 'srs' || pat) return open(choose()); const [k, i] = id.split('-'), n = k[0] === 'o' ? OLD[k[1]].length : SETS[k][2](); let j = (+i + 1) % n, c = 0; while (S.solved[`${k}-${j}`] && c++ < n) j = (j + 1) % n; if (k === 'o1' && c >= n) return open('o3-0'); mode = `${k}-${j}`; history.replaceState(null, '', '#puzzle-' + mode); open(mode); }
  open(choose()); return () => { alive = false; tok++; bd?.destroy(); };
}
function solve(P) { const out = []; let x = P.st; for (let l = P.n; l > 0; l -= 2) { const m = legalMoves(x).find(q => forces(x, q, l)); if (!m) break; out.push(toUsi(m)); x = apply(x, m); const r = isMate(x) ? null : bestReply(x, l - 2); if (!r) break; out.push(toUsi(r)); x = apply(x, r); } return out; }
function rateUp(p, win) { const e = 1 / (1 + 10 ** ((p - S.rate.r) / 400)), k = S.rate.n < 15 ? 44 : 22; S.rate.r = Math.max(200, S.rate.r + k * (win - e)); S.rate.n++; save(); }
// ----- three-minute rush -----
function rush(root) {
  let alive = true, tok = 0, n = 0, miss = 0, end = 0, timer = 0, bd = null, used = new Set(); const info = h('div.rinfo'), body = h('div.les'), foot = h('div.foot'); root.append(h('header.ltop', iconBtn('close', 'やめる', () => back('quiz')), h('h1', '1手詰ラッシュ')), info, body, foot);
  const intro = () => { body.replaceChildren(h('div.say', ippo('joy'), h('div.bub', rich('**3分間**で、1手詰をどれだけ解けるかな？\nだんだんむずかしくなるよ。**3回まちがえたら**そこで終わり。'))), S.rush ? h('p.card.ctr', '最高記録 ', h('b', S.rush + '問')) : ''); foot.replaceChildren(btn('スタート！', start, 'red w')); };
  const tick = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); info.replaceChildren(h('b', `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`), h('span', `${n}問`), h('em', '●'.repeat(3 - miss) + '○'.repeat(miss))); if (!s) finish(); };
  function start() { end = Date.now() + 180000; timer = setInterval(tick, 250); foot.replaceChildren(h('p.sub.ctr', '1手で詰ませよう')); tick(); next(); }
  function next() { const a = MATE[1], lo = Math.min(a.length - 12, Math.floor(n * a.length / 34)), c = [...Array(Math.min(24, a.length - lo))].map((_, i) => lo + i).filter(i => !used.has(i)), i = pick(c.length ? c : [Math.random() * a.length | 0]); used.add(i); const st = fromSfen(a[i][0]); bd?.destroy(); bd = new Board({ names: ['攻め方', '玉方'], can: s => s === 0, onMove: async m => { const my = ++tok, x = apply(st, m); await bd.play(m, x, Math.min(220, S.set.speed)); if (my !== tok || !alive || !timer) return; bd.busy = true; if (isMate(x)) { n++; S.solved['m1-' + i] ||= 1; bd.mark([[m.to, 'ok']]); await wait(220); } else { miss++; srsAdd('m1-' + i, {}); bd.mark([[m.to, 'ng']]); const f = mates1(st)[0]; await wait(250); bd.show(st); bd.hintMove(f, 'gold'); await wait(900); if (miss >= 3) return finish(); } if (alive && timer) next(); } }); bd.show(st); body.replaceChildren(bd.el); }
  function finish() { if (!timer) return; clearInterval(timer); timer = 0; tok++; bd?.destroy(); const best = n > (S.rush || 0); if (best) S.rush = n; if (best && n > 4) cheer(); if (n) gain(Math.min(30, n * 2), 'q', n); save(true); info.replaceChildren(); body.replaceChildren(h('div.fin', ippo(n ? 'joy' : 'smile', best && n > 9), h('h1', n ? `${n}問クリア！` : 'おしい！ もう一回！'), h('p', best ? '新記録！' : `最高記録は${S.rush}問`), miss > 0 && h('p.sub', 'まちがえた問題は「復習」に入れておいたよ。'), miss > 0 && btn('まちがえた問題を、いま解き直す', () => back('puzzle-srs'), 'gold mt', 'redo'))); foot.replaceChildren(h('div.row', btn('おわる', () => back('quiz'), 'gr sub'), btn('もう一回', () => { n = miss = 0; used.clear(); start(); }, 'gr red'))); }
  intro(); return () => { alive = false; clearInterval(timer); timer = 0; tok++; bd?.destroy(); };
}
