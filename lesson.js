// Plays one lesson, step by step.
import { whyMate } from './analysis.js';
import { h, btn, iconBtn, icon, rich, ask, shuffle, wait, sheet, cheer, pick, today } from './ui.js';
import { S, save, gain, srsAdd, streak, rank } from './store.js';
import { Board, koma, komaEl, mini } from './board.js';
import { ippo } from './mascot.js';
import { COURSE, lessonById, nextLesson } from './course.js';
import { setup, fromSfen, fromUsi, toUsi, apply, targets, idx, sq, legalMoves, inCheck, isMate, checkers, kingAt, loose, attackers, notation, sqName } from './rules.js';
import { forces, bestReply, mates1 } from './tsume.js';
import { drillById, opening } from './openings.js';
import { newGame } from './play.js';
import { showMap } from './learn.js';
import { gloss } from './words.js';
import { go, back } from './app.js';

export const place = (b, turn = 0) => { if (!b) return setup(''); if (typeof b !== 'string') return b; if (b.includes('/')) return fromSfen(b); const [p, hd = '', fo = ''] = b.split('|').map(s => s.trim()); return setup(p, hd, fo, turn); };
const NAMES = ['自分', '相手'];
export const okMoves = (s, st) => {   // the accepted answers of a "move" step, as a test
  if (Array.isArray(s.ok)) return m => s.ok.includes(toUsi(m));
  const K = kingAt(st, st.turn), ch = checkers(st, st.turn); const f = { check: m => inCheck(apply(st, m), 1 - st.turn), mate: m => isMate(apply(st, m)), king: m => m.from === K, capture: m => ch.includes(m.to), block: m => m.from !== K && !ch.includes(m.to), guard: m => { const n = apply(st, m); return n.board[idx(s.at)] && n.board[idx(s.at)].s === st.turn && m.from !== idx(s.at) && !loose(n.board, idx(s.at)); },
    flee: m => m.from === idx(s.at) && !loose(apply(st, m).board, m.to), safe: m => !mates1(apply(st, m)).length, threat: m => { const n = apply(st, m); return !inCheck(n, 1 - st.turn) && mates1({ ...n, turn: st.turn }).length > 0; } }[s.ok]; return f;
};
export function tapAnswer(s, st) {
  if (Array.isArray(s.sq)) return s.sq.map(idx); const [k, a] = s.sq.split(':');
  if (k === 'moves') return targets(st.board, idx(a)); if (k === 'loose') return st.board.flatMap((p, i) => p && p.s === 0 && p.t !== 'K' && loose(st.board, i) ? [i] : []);
  if (k === 'foeloose') return st.board.flatMap((p, i) => p && p.s === 1 && p.t !== 'K' && loose(st.board, i) ? [i] : []);
  if (k === 'guarded') return st.board.flatMap((p, i) => p && p.s === 0 && p.t !== 'K' && attackers(st.board, i, 0).length ? [i] : []); return [];
}
// problems that fit a lesson: [set or pattern, label]
const MORE = { u3l2: ['d', '守りの一手をやってみる'], u3l5: ['m1', '1手詰をもっと解く'], u4l2: ['t', '次の一手を解いてみる'], u11l1: ['t', '次の一手を解いてみる'], u11l4: ['t', '次の一手を解いてみる'], u8l1: ['k', '両取りなどの手筋をさがす'], u8l2: ['pat_tataki', '「たたきの歩」の問題を解く'], u8l4: ['pat_fundoshi', '「ふんどしの桂」の問題を解く'], u8l6: ['k', '手筋の問題をもっと解く'], u8l5: ['d', '守りの一手で、玉を助ける練習'], u9l1: ['pat_head', '「頭金」の問題を解く'], u9l3: ['b', '必至問題を解いてみる'], u9l4: ['m3', '3手詰をもっと解く'], u9l5: ['pat_sac', '「捨て駒」の問題を解く'] };
const TRY = { u5l6: '', u6l2: 'shi', u6l4: 'ya', u6l5: 'ana', u7l2: 'bo', u7l4: 'shi', u7l5: 'naka' };   // lessons that lead straight into a game with the opening guide
const YES = ['正解！', 'いいね！', 'そのとおり！', 'ばっちり！'], NO = ['おしい！', 'もう一度考えてみよう', 'ちょっと違うみたい'];

// "今日のおさらい": six questions from finished lessons: two not seen for the longest time, the others mostly from the later chapters
const INSIDE = new Set('u5l1_2 u5l5_5 u11l1_2 u11l1_6 u10l1_2'.split(' '));   // these only make sense inside their lesson
function mix() {
  const seen = l => S.lessons[l.id].rv || S.lessons[l.id].at || 0, all = COURSE.flatMap(u => u.lessons).filter(l => S.lessons[l.id]), w = new Map(all.map((l, i) => [l, i + Math.random() * 18])), old = all.slice().sort((a, b) => seen(a) - seen(b)).slice(0, 2), L = [...old, ...all.filter(l => !old.includes(l)).sort((a, b) => w.get(b) - w.get(a))], src = new Map();
  for (let r = 0; r < 4 && src.size < 6; r++) for (const l of L) { if (src.size >= 6) break; const c = l.steps.map((s, i) => [s, i]).filter(([s, i]) => ['tap', 'move', 'mate', 'quiz'].includes(s.t) && !src.has(s) && !INSIDE.has(`${l.id}_${i}`)), b = c.filter(([s]) => s.t !== 'quiz'); if (c.length) { const [s, i] = pick(b.length && Math.random() < .7 ? b : c); src.set(s, `${l.id}_${i}`); } }
  return src.size ? { id: 'mix', title: '今日のおさらい', steps: shuffle([...src.keys()]), mix: true, src, k: 'P' } : null;
}
export function render(root, id) {
  const L = id === 'mix' ? mix() : lessonById(id) || drillById(id); if (!L) { back('learn'); return; } const home = L.drill ? 'open-' + L.drill : 'learn'; let alive = true, bd = null, tok = 0;
  const queue = L.steps.map(s => ({ s, again: false })); let i = 0, miss = 0, total = queue.length, done = 0; const t0 = Date.now();
  const bar = h('i', { style: 'width:0%' }), body = h('div.les'), foot = h('div.foot'); let started = false;
  root.append(h('header.ltop', iconBtn('close', 'やめる', async () => { if (!started || done === 0 || await ask('レッスンをやめる？', 'ここまでの進みは残りません。', 'やめる', 'つづける', 'red')) back(home); }), h('div.bar', { role: 'progressbar' }, bar)), body, foot);
  const face = (m, t) => h('div.say', ippo(m), h('div.bub', gloss(rich(t), L.id)));
  const setFoot = (...k) => { foot.className = 'foot'; foot.replaceChildren(...k); };
  const board = (st, o = {}) => { bd?.destroy(); bd = new Board({ trays: false, names: NAMES, coords: true, style: L.id.startsWith('u1') ? 'ichi' : undefined, ...o }); bd.show(st, o.last || []); return bd; };
  const hands = st => Object.values(st.hands[0]).some(Boolean) || Object.values(st.hands[1]).some(Boolean);
  const deco = (s, b) => { if (s.hi) b.mark(s.hi.map(x => [idx(x), 'hi'])); if (s.st) b.mark(s.st.map(x => [idx(x), 'star2'])); if (s.mk) b.mark(s.mk.map(([x, k, t]) => [idx(x), k, t])); if (s.ar) b.arrows(s.ar.map(([a, c, k]) => [a ? idx(a) : null, idx(c), k])); };
  function verdict(ok, text, next, extra) {
    foot.className = 'foot ' + (ok ? 'ok' : 'ng'); foot.replaceChildren(h('div.vd', icon(ok ? 'check' : 'redo'), h('b', ok ? YES[Math.random() * YES.length | 0] : NO[Math.random() * NO.length | 0])), text && gloss(rich(text, 'p'), L.id), h('div.row', extra, btn(ok ? 'つづける' : 'もう一度', next, (ok ? 'grn' : 'red') + ' gr'))); foot.querySelector('.btn:last-child').focus({ preventScroll: true });
  }
  // records a miss once per step and asks the step again at the end
  function missed() { const q = queue[i]; miss++; if (!q.m) { q.m = true; if (!L.drill && (q.s.t === 'move' || q.s.t === 'mate')) srsAdd(`l-${L.mix ? L.src.get(q.s) : `${L.id}_${L.steps.indexOf(q.s)}`}`, {}); if (!q.again) { queue.push({ s: q.s, again: true }); total++; } } }
  function right(text) { started = true; done++; bar.style.width = done / total * 100 + '%'; verdict(true, text, () => { i++; step(); }); }

  const kinds = {
    say(s) { const st = s.b != null ? place(s.b, s.turn) : null, b = st && board(st, { trays: hands(st) }); body.replaceChildren(face(s.face || 'smile', s.text), b ? b.el : ''); if (b) deco(s, b); setFoot(btn(s.go || 'つぎへ', () => { started = true; done++; bar.style.width = done / total * 100 + '%'; i++; step(); }, 'pri w')); },
    quiz(s) {
      const st = s.b != null ? place(s.b, s.turn) : null, b = st && board(st, { trays: hands(st) }); const o = s.keep ? s.opts.map((t, k) => [t, k]) : shuffle(s.opts.map((t, k) => [t, k])); let end = false;
      const list = h('div.opts' + (s.pics ? '.pics' : ''), o.map(([t, k]) => h('button.opt', { type: 'button', 'data-k': k, onclick: e => { if (end) return; const c = e.currentTarget; if (k === s.a) { end = true; c.classList.add('ok'); right(s.why); } else { missed(); c.classList.add('ng'); c.disabled = true; const w = s.no?.[k]; verdict(false, w || s.hint || '', () => setFoot(h('p.sub.ctr', 'もう一度えらんでね'))); } } }, s.pics ? mini(place(s.pics[k])) : null, t && rich(t))));
      body.replaceChildren(h('p.qq', rich(s.q)), b ? b.el : '', list); if (b) deco(s, b); setFoot();
    },
    tap(s) {
      const st = place(s.b, s.turn), ans = tapAnswer(s, st), one = ans.length === 1 && s.one !== false; let sel = new Set(), end = false, tries = 0; const b = board(st, { trays: hands(st), onTap: x => { if (end) return; if (one) sel.clear(); sel.has(x) ? sel.delete(x) : sel.add(x); draw(); if (one) judge(); } });
      const draw = () => { b.clear(); deco(s, b); b.mark([...sel].map(x => [x, 'pick'])); setFoot(btn('こたえる', judge, 'pri w')); foot.querySelector('.btn').disabled = !sel.size; };
      const judge = () => { const good = sel.size === ans.length && ans.every(x => sel.has(x)); if (good) { end = true; b.clear(); b.mark(ans.map(x => [x, 'ok'])); right(s.why); return; } missed(); tries++; b.clear(); const extra = [...sel].filter(x => !ans.includes(x)); b.mark([...sel].map(x => [x, ans.includes(x) ? 'ok' : 'ng'])); if (tries > 1) b.mark(ans.filter(x => !sel.has(x)).map(x => [x, 'hi']));
        verdict(false, (one ? `そこは${sqName([...sel][0])}。` : extra.length ? '赤いマスは違うよ。' : 'まだ足りないマスがあるよ。') + (tries > 1 ? '青いわくが正解のマス。' : s.hint || ''), () => { sel = new Set([...sel].filter(x => ans.includes(x) && !one)); draw(); if (one) setFoot(); }); };
      body.replaceChildren(h('p.qq', rich(s.q)), b.el); deco(s, b); if (one) setFoot(h('p.sub.ctr', '盤のマスをタップ')); else draw();
    },
    move(s) {
      const st = place(s.b, s.turn), test = okMoves(s, st); let tries = 0; const b = board(st, { trays: s.trays !== false && hands(st), can: x => x === st.turn, onMove: play });
      async function play(m) { const my = ++tok; const nx = apply(st, m), good = test(m); if (!await b.play(m, nx) || my !== tok || !alive) return; b.busy = true;
        if (good) { if (s.then) { let cur = nx, last = m; for (const u of s.then) { await wait(350); if (my !== tok || !alive) return; const r = fromUsi(u), q = apply(cur, r); b.busy = false; await b.play(r, q); b.busy = true; cur = q; } } if (my !== tok || !alive) return; right(s.why); }
        else { missed(); tries++; const u = toUsi(m), t = (s.ng && (s.ng[u] || s.ng[u.slice(0, 2)])) || s.hint || ''; verdict(false, t, () => { b.busy = false; b.show(st); b.clear(); deco(s, b); if (tries > 1) { const a = legalMoves(st).find(x => test(x)); if (a) b.hintMove(a, 'gold'); } setFoot(h('p.sub.ctr', tries > 1 ? '矢印のように動かしてみよう' : '駒をタップして動かそう')); }); } }
      body.replaceChildren(h('p.qq', rich(s.q)), b.el); deco(s, b); setFoot(h('p.sub.ctr', st.hands[0] && hands(st) ? '駒や持ち駒をタップして動かそう' : '駒をタップして動かそう'));
    },
    stars(s) {
      let st = setup(s.b), left = new Set(s.st.map(idx)), n = 0; const b = board(st, { onMove: async m => { const nx = apply(st, m); nx.turn = 0; nx.hands = [{}, {}]; if (!await b.play(m, nx) || !alive) return; st = nx; n++; left.delete(m.to); dr(); if (!left.size) { b.busy = true; right((s.why || '★をぜんぶ取ったね！') + (s.max && n > s.max ? ` ${n}手かかったけど、${s.max}手でも取れるよ。` : '')); } } });
      const dr = () => { b.clear(); b.mark([...left].map(x => [x, 'star2'])); }; body.replaceChildren(h('p.qq', rich(s.q)), b.el); dr(); setFoot(h('p.sub.ctr', `駒を動かして★を取ろう${s.max ? `（${s.max}手で取れる）` : ''}`));
    },
    pairs(s) {
      const L2 = shuffle(s.p.map((x, k) => [x[0], k])), R2 = shuffle(s.p.map((x, k) => [x[1], k])); let a = null, left = s.p.length, bad = false; const mk = (list, side) => list.map(([t, k]) => h('button.opt', { type: 'button', 'data-k': k, 'data-side': side, onclick: e => { const c = e.currentTarget; if (c.disabled) return; if (!a || a.side === side) { a?.el.classList.remove('sel'); a = { el: c, k, side }; c.classList.add('sel'); return; } if (a.k === k) { for (const x of [a.el, c]) { x.disabled = true; x.classList.remove('sel'); x.classList.add('ok'); } if (!--left) right(s.why || (bad ? 'ぜんぶつながったね。' : 'ぜんぶ一発でつながった！')); } else { bad = true; const x = a.el; for (const y of [x, c]) { y.classList.remove('sel'); y.classList.add('ng'); setTimeout(() => y.classList.remove('ng'), 500); } } a = null; } }, side === 0 && s.koma ? h('span', { class: 'kw big', svg: koma(t, 0, 'ichi') }) : rich(t)));
      body.replaceChildren(h('p.qq', rich(s.q || '合うものどうしをつなごう')), h('div.pair', h('div', mk(L2, 0)), h('div', mk(R2, 1)))); setFoot(h('p.sub.ctr', '左と右を1つずつタップ'));
    },
    line(s) {   // walk through a sequence; own moves are asked, the others are played
      let st = place(s.b), k = 0, slip = 0, seq = s.line.slice(); const me = s.me || 0, log = h('div'), b = board(st, { trays: true, flip: me === 1, can: x => x === me, onMove: mine });
      const text = (t, m = 'smile') => log.replaceChildren(face(m, t)); let prev = null;
      // in drills without arrows the order may differ, as long as the rest of the sequence still works
      function reorder(u) {
        const j = seq.findIndex((x, i) => i > k && (i - k) % 2 === 0 && x[0] === u); if (!s.blind || !L.drill || j < 0) return false; const own = []; for (let i = k; i <= j; i += 2) own.push(seq[i]); const n = seq.slice(); own.unshift(own.pop()); own.forEach((x, i) => { n[k + 2 * i] = x; });
        let x = st; for (let i = k; i < n.length; i++) { const m = legalMoves(x).find(q => toUsi(q) === n[i][0]); if (!m) return false; const cap = x.board[m.to]; x = apply(x, m); if (i > k && i <= j && cap && (i - k) % 2) return false; } seq = n; return true;
      }
      async function mine(m) { const my = ++tok; let [u] = seq[k]; if (toUsi(m) !== u && reorder(toUsi(m))) { u = toUsi(m); text('その順番でもだいじょうぶ！', 'joy'); }
        if (toUsi(m) !== u) { slip++; if (slip === 1) missed(); const nx = apply(st, m); await b.play(m, nx); if (my !== tok || !alive) return; b.busy = true; verdict(false, s.blind && L.drill ? 'ここでは、まだ別の手が先だよ。矢印を見てね。' : 'ここでは別の手を指してみよう。矢印を見てね。', () => { b.busy = false; b.show(st, prev ? [prev.to] : []); b.hintMove(fromUsi(u), 'gold'); setFoot(h('p.sub.ctr', '矢印のように動かそう')); }); return; }
        await put(m, my); }
      async function put(m, my) { const nx = apply(st, m); if (!await b.play(m, nx) || my !== tok || !alive) return; st = nx; prev = m; k++; slip = 0; bar.style.width = (done + k / seq.length) / total * 100 + '%'; next(); }
      async function next() { if (k >= seq.length) { b.busy = true; right(s.why); return; } const [u, t] = seq[k], m = fromUsi(u);
        if (st.turn === me) { text(t || (s.blind && k > 1 ? 'つぎは？ 順番は少し前後してもOK。' : 'つぎの手は？'), 'smile'); if (!s.blind) b.hintMove(m, 'gold'); const more = Math.ceil((seq.length - k) / 2); setFoot(h('p.sub.ctr', (s.blind ? '自分で考えて指してみよう' : '矢印のように動かそう') + (seq.length > 6 && more > 1 ? `（あと${more}手）` : ''))); }
        else { b.busy = true; const my = ++tok; if (t) { text(t, 'think'); } await wait(t ? 700 : 350); if (my !== tok || !alive) return; b.busy = false; await put(m, my); } }
      body.replaceChildren(log, b.el); setFoot(); next();
    },
    mate(s) {
      const st0 = place(s.b); let st = st0, left = s.n || 1, tries = 0; const b = board(st, { trays: true, names: ['攻め方', '玉方'], can: x => x === 0, onMove: play });
      async function play(m) { const my = ++tok, ok = forces(st, m, left), nx = apply(st, m); if (!await b.play(m, nx) || my !== tok || !alive) return; b.busy = true;
        if (isMate(nx)) { right(s.why || '詰み！ どこにも逃げられないね。'); const w = whyMate(nx); b.clear(); b.mark(w.v.m); b.arrows(w.v.a); return; }
        if (ok) { const r = bestReply(nx, left - 2), q = apply(nx, r); await wait(300); if (my !== tok || !alive) return; b.busy = false; await b.play(r, q); st = q; left -= 2; setFoot(h('p.sub.ctr', `いい手！ あと${left}手で詰み`)); return; }
        missed(); tries++; let t = '王手になっていないよ。詰将棋は王手を続けるのがルール。'; if (inCheck(nx, 1)) { const r = bestReply(nx, Math.max(1, left - 2)); t = `王手だけど、${notation(nx, r, m.to)} で助かってしまう。`; b.arrows([[r.drop ? null : r.from, r.to, 'red']]); }
        verdict(false, t, () => { b.busy = false; st = st0; left = s.n || 1; b.show(st); b.clear(); if (tries > 1) { const a = legalMoves(st).find(x => forces(st, x, left)); if (a) b.hintMove(a, 'gold'); } setFoot(h('p.sub.ctr', '最初からやってみよう')); }); }
      body.replaceChildren(h('p.qq', rich(s.q || `${left}手で詰ませよう`)), b.el); deco(s, b); setFoot(h('p.sub.ctr', '盤の駒か持ち駒をタップ'));
    },
  };
  function step() { tok++; if (!alive) return; if (i >= queue.length) return finish(); const { s, again } = queue[i]; root.step = s; root.parentElement.scrollTop = 0; body.className = 'les t-' + s.t; kinds[s.t](s); if (again) body.prepend(h('p.again', icon('redo'), 'さっきの復習')); }
  function finish() {
    bd?.destroy(); bd = null; const first = !L.mix && !S.lessons[L.id], perfect = miss === 0, xp = (first ? 20 : L.mix ? 12 : 8) + (perfect ? 10 : 0), before = rank().i; if (L.mix) { S.mix = today(); for (const k of L.src.values()) S.lessons[k.split('_')[0]].rv = Date.now(); } else { const o = S.lessons[L.id] ||= { n: 0, best: 99 }; o.n++; o.best = Math.min(o.best, miss); o.at = Date.now(); } const full = gain(xp, 'l'); save(true); window.ippoCount?.('lesson'); const up = rank().i > before, n = L.drill || L.mix ? null : nextLesson(L.id), days = streak(); bar.style.width = '100%'; if (perfect || up) cheer();
    body.className = 'les fin'; body.replaceChildren(h('div.promo', h('div.flip', komaEl(L.k || 'P', 0, 'a'), komaEl(({ G: 'G', K: 'K' })[L.k] || '+' + (L.k || 'P'), 0, 'b')), ippo('joy', perfect)), h('h1', perfect ? 'ノーミスでクリア！' : L.mix ? 'おさらい完了！' : L.drill ? '手順をおぼえた！' : 'レッスンクリア！'), h('p.sub', L.title), h('div.res', h('div', h('b', '+' + xp), h('span', '経験値')), h('div', h('b', miss), h('span', 'まちがい')), h('div', h('b', days), h('span', '日連続'))), up && h('p.card.up', icon('star'), `位が上がった！ いまは「${rank().name}」`), full && h('p.card.up', icon('star'), '今日のメニューを全部クリア！ +30'), L.sum && h('div.card.sum', h('h3', L.drill ? 'この戦法のコツ' : 'きょうのポイント'), h('ul', L.sum.map(t => rich(t, 'li')))), L.id in TRY && h('div.card.try', h('p.small', TRY[L.id] ? `実戦でためすと、ぐっと身につくよ。対局中に「次の目標」が出るから安心。` : '次は、自分の戦法を1つえらんでみよう。手順の練習も、対局中のガイドもあるよ。'), TRY[L.id] ? btn(`${opening(TRY[L.id]).name}で対局する`, () => newGame({ level: Math.min(20, S.reco || 1), side: '0', guide: TRY[L.id] }, true), 'red w mt', 'play') : btn('戦法をえらぶ', () => back('open'), 'gold w mt', 'learn')), L.id in MORE && btn(MORE[L.id][1], () => go('puzzle-' + MORE[L.id][0] + (MORE[L.id][0].startsWith('pat_') ? '' : '-next')), 'gold w mt', 'quiz'));
    foot.className = 'foot'; foot.replaceChildren(h('div.row', btn(L.drill || L.mix ? 'もどる' : 'コースへ', () => { if (!L.mix) showMap(); back(home); }, 'gr sub'), L.drill && !opening(L.drill).noguide ? btn('この戦法で対局', () => newGame({ level: Math.min(20, S.reco || 1), side: String(L.line.me), guide: L.drill }, true), 'gr pri') : n ? btn('次のレッスン', () => back('lesson-' + n.id), 'gr pri') : btn('対局へ', () => back('play'), 'gr pri')));
  }
  step(); return () => { alive = false; tok++; bd?.destroy(); };
}
