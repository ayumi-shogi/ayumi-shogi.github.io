// "お手本の一局": whole games by this app's own engine. The board moves step by step; at the key moments the player has to find the winner's move.
import { h, btn, iconBtn, icon, head, rich, wait, toast } from './ui.js';
import { S, save, gain } from './store.js';
import { Board, mini } from './board.js';
import { ippo } from './mascot.js';
import { START, fromSfen, fromUsi, apply, legalMoves, toUsi, notation, LONG } from './rules.js';
import { facts } from './analysis.js';
import { guardText } from './game.js';
import { opening } from './openings.js';
import { newGame } from './play.js';
import { gloss } from './words.js';
import { paint } from './cards.js';
import { MODELS } from './models.js';
import { go, back } from './app.js';
const lineOf = g => opening(g.o).lines[+g.id.slice(g.o.length)], count = g => Object.keys(g.q).length, plies = g => g.mv.split(' ').length;
// the position in which the opening is ready, seen from the winner's side
const formed = g => { let st = fromSfen(START); g.mv.split(' ').slice(0, lineOf(g).line.length).forEach(u => { st = apply(st, fromUsi(u)); }); return st; };
let from = 'models';   // where the game was opened: the list or the page of an opening
export const modelsOf = o => MODELS.filter(g => g.o === o);
export const modelCard = g => { const n = count(g), r = (S.model || {})[g.id]; return h('button.card.md', { type: 'button', onclick: () => { from = location.hash.startsWith('#open-') ? location.hash.slice(1) : 'models'; go('model-' + g.id); } }, h('div.goal', mini(formed(g), [], !!g.me)), h('div', h('b', lineOf(g).title), h('small', `${plies(g)}手・問題${n}問`), h('small', { class: r != null ? 'okk' : '' }, S.mdg && S.mdg.id === g.id && S.mdg.k > 0 ? `${S.mdg.k}手目のつづきから` : r != null ? (r === n ? '全問正解！' : `最高 ${r}／${n}`) : 'まだ見ていないよ'))); };

export function render(root, arg, name) {
  if (name === 'models') { root.append(head('お手本の一局', () => back('quiz')), h('div.say', ippo('smile'), h('div.bub', rich('序盤から詰みまで、一局をまるごと見てみよう。大事な場面では、**お手本の次の一手**を当ててね。強くなる人がむかしから続けている練習だよ。'))), h('div.mdl', MODELS.map(modelCard))); return; }
  const g = MODELS.find(x => x.id === arg) || MODELS[0], o = opening(g.o), L = lineOf(g), mv = g.mv.split(' '), nq = count(g), old = S.mdg && S.mdg.id === g.id && S.mdg.k > 0 && S.mdg.k < mv.length ? S.mdg : null;
  let k = 0, st = fromSfen(START), prev = null, alive = true, tok = 0, right = 0, seen = 0, tries = 0, asking = false, helped = false, qt = '';
  const find = () => legalMoves(st).find(m => toUsi(m) === mv[k]), mine = () => st.turn === g.me;
  if (old) { for (; k < old.k; k++) { const m = find(); prev = m.to; st = apply(st, m); } right = old.right; seen = old.seen; }
  const bar = h('i'), note = h('div.mdt', { 'aria-live': 'polite' }), foot = h('div.foot'), bd = new Board({ flip: !!g.me, names: g.me ? ['相手', 'お手本'] : ['お手本', '相手'], can: s => asking && s === g.me, onMove: guess });
  root.append(h('header.ltop', iconBtn('back', 'もどる', () => back(from)), h('h1', L.title), h('div.sp'), h('span', { class: 'tag', id: 'mdn' })), h('div.bar.th.mdb', bar), h('div.les', bd.el, note), foot); bd.show(st, prev == null ? [] : [prev]);
  const mark = () => { bar.style.width = k / mv.length * 100 + '%'; root.querySelector('#mdn').textContent = `${k}／${mv.length}手`; }, keep = () => { S.mdg = { id: g.id, k, right, seen }; save(); };
  const say = t => note.replaceChildren(h('p.mtx', rich(t))), tools = (...b) => { foot.className = 'foot'; foot.replaceChildren(h('div.row', ...b)); };

  // what to say about a move: the words of the opening lesson, later the usual reasons
  function words(m, nx) { const w = L.line[k] && L.line[k][1], a = w ? [w] : k < L.line.length ? [] : facts(st, m, nx, prev, mine(), k), v = a.vis && a.vis.get(a[0]); return { t: notation(st, m, prev), a: a.slice(0, mine() ? 2 : 1), me: mine(), v: v && !v.b ? v : null, o: { before: st, m, after: nx } }; }
  const light = c => { if (c.v) paint(bd, c.v, c.o, !c.me); };   // arrows for what the move is about; red when it is the other side's
  const row = c => h('div', { class: 'mm' + (c.me ? ' me' : '') }, h('b', c.t), h('div', c.a.map(t => gloss(rich(t, 'p')))));
  async function step(ms) { const m = find(), nx = apply(st, m), c = words(m, nx); if (!await bd.play(m, nx, ms) || !alive) return null; bd.busy = false; prev = m.to; st = nx; k++; mark(); return c; }

  // the three parts of a game are announced when they begin
  function phase() { const t = k === g.p[0] ? '**ここから中盤**　駒がぶつかりはじめたよ。' : k === g.p[1] ? '**ここから終盤**　相手の玉に、せまっていこう。' : ''; if (t) note.append(h('p.mph', rich(t))); }
  // one tap: the next move of the winner and the answer to it
  async function next() {
    const my = ++tok; asking = false; bd.clear(); note.replaceChildren(); foot.classList.add('off');
    for (;;) { if (k >= mv.length) return finish(); if (k in g.q) return ask(); phase(); const own = mine(), c = await step(); if (!c || my !== tok) return; note.append(row(c)); light(c); if (own) break; await wait(c.v ? 700 : 250); if (my !== tok) return; }
    if (k < mv.length && !(k in g.q) && !mine()) { await wait(bd.over.firstChild || bd.marksEl.firstChild ? 1100 : 500); if (my !== tok || !alive) return; phase(); const c = await step(); if (!c || my !== tok) return; note.append(row(c)); light(c); }
    keep(); if (k >= mv.length) return finish(); ready();
  }
  const ready = () => { foot.classList.remove('off'); const left = Object.keys(g.q).filter(i => +i >= k).length; tools(btn(left ? '問題まで早送り' : '最後まで早送り', skip, 'gr sub'), btn('つぎへ', next, 'gr pri')); };
  async function skip() { const my = ++tok; asking = false; bd.clear(); say('早送り中…'); foot.classList.add('off'); let c = null; while (k < mv.length && !(k in g.q)) { c = await step(170); if (!c || my !== tok) return; await wait(60); if (my !== tok) return; } keep(); if (k >= mv.length) return finish(); if (c) note.replaceChildren(row(c)); ask(); }

  // a key moment
  function ask() { const no = Object.keys(g.q).filter(i => +i <= k).length; asking = true; tries = 0; helped = false; phase(); keep(); foot.classList.remove('off'); qt = `**第${no}問**　あなたなら、どう指す？`; idle(); }
  function idle(t) { foot.className = 'foot'; foot.replaceChildren(...[h('p.ctr.qf', rich(t || qt)), h('div.tools.in', [['bulb', 'ヒント', hint], ['eye', '答えを見る', () => show(false)]].map(([ic, tx, f]) => h('button', { type: 'button', onclick: f }, icon(ic), tx)))].filter(Boolean)); }
  function hint() { helped = true; const m = find(); bd.clear(); if (m.drop) idle(`持ち駒の${LONG[m.drop]}を使うよ`); else { bd.mark([[m.from, 'hi']]); idle('青いわくの駒を動かすよ'); } }
  async function guess(m) {
    const my = ++tok, u = toUsi(m), best = find(), at = st, nx = apply(st, m); asking = false; bd.clear(); if (!await bd.play(m, nx) || my !== tok || !alive) return; bd.busy = false;
    if (u === mv[k]) { if (tries < 2 && !helped) right++; seen++; const c = words(m, nx); prev = m.to; st = nx; k++; mark(); keep(); return done(c, tries ? '正解！' : 'お手本と同じ手！', 'ok'); }
    if (g.q[k].split(' ').includes(u)) { if (!helped) right++; seen++; const t = notation(at, m, prev); await wait(500); if (my !== tok || !alive) return; bd.show(at, prev == null ? [] : [prev]); await wait(200); const c = await step(); if (!c || my !== tok) return; keep(); return done(c, `${t}も、良い手！`, 'ok', `お手本は**${c.t}**をえらんだよ。`); }
    tries++; const why = guardText(at, m); await wait(350); if (my !== tok || !alive) return; bd.show(at, prev == null ? [] : [prev]); if (tries > 1) return show(true); asking = true; bd.clear();
    foot.className = 'foot ng'; foot.replaceChildren(h('div.vd', icon('redo'), h('b', 'おしい！')), rich(why ? `その手だと、${why}　もう1回だけ、さがしてみよう。` : 'もっといい手があるよ。もう1回だけ、さがしてみよう。', 'p'), h('div.row', btn('ヒント', hint, 'gr sub'), btn('答えを見る', () => show(false), 'gr sub')));
  }
  async function show(missed) { const my = ++tok; asking = false; bd.clear(); foot.classList.add('off'); const m = find(); seen++; bd.arrows([[m.drop ? null : m.from, m.to, 'gold']]); await wait(750); if (my !== tok || !alive) return; bd.clear(); const c = await step(); if (!c || my !== tok) return; keep(); done(c, missed ? `お手本は、${c.t}` : `答えは、${c.t}`, missed ? 'ng' : ''); }
  // the reasons go into the panel at the bottom, so that they can be read next to the board on every phone
  function done(c, t, cls, more) { note.replaceChildren(); foot.className = 'foot ' + cls; foot.replaceChildren(...[h('div.vd', cls && icon(cls === 'ok' ? 'check' : 'eye'), h('b', t)), more && rich(more, 'p'), ...(c.a.length ? c.a : ['お手本の手だよ。']).map((x, i) => gloss(h('p.why', !i && !t.includes(c.t) && h('b.nta', c.t), rich(x)))), h('div.row', btn('つぎへ', next, 'gr ' + (cls === 'ok' ? 'grn' : 'pri')))].filter(Boolean)); foot.querySelector('.btn:last-child').focus({ preventScroll: true }); }

  function finish() {
    tok++; asking = false; S.mdg = null; const M = S.model ||= {}, first = M[g.id] == null; M[g.id] = Math.max(M[g.id] || 0, right); const full = gain(first ? 25 : 10, 'g'); save(true); foot.classList.remove('off'); mark();
    note.replaceChildren(); const box = root.querySelector('.les'); box.className = 'les fin'; bd.destroy(); box.replaceChildren(ippo('joy', right === nq), h('h1', right === nq ? 'ぜんぶ当てた！' : '一局、見とどけた！'), h('p.sub', `${L.title}（${mv.length}手で詰み）`), h('div.res', h('div', h('b', `${right}／${nq}`), h('span', '当てた手')), h('div', h('b', '+' + (first ? 25 : 10)), h('span', '経験値'))), full ? h('p.card.up', icon('star'), '今日のメニューを全部クリア！ +30') : '',
      h('div.card.sum', h('h3', 'この一局のポイント'), gloss(h('ul', [L.why, ...(L.title.includes('受け') ? [] : o.plus)].filter(Boolean).map(t => rich(t, 'li'))))), !o.noguide && !g.me ? h('div.card.try', h('p.small', '見た流れを、自分の対局でためしてみよう。対局中に「次の目標」が出るよ。'), btn(`${o.name}で対局する`, () => newGame({ level: Math.min(20, S.reco || 1), side: '0', guide: o.id }, true), 'red w mt', 'play')) : '');
    foot.className = 'foot'; foot.replaceChildren(h('div.row', btn('もう一度', () => { go('models', true); setTimeout(() => go('model-' + g.id), 60); }, 'gr sub'), btn(from === 'models' ? '一覧にもどる' : '戦法のページへ', () => back(from), 'gr pri'))); root.parentElement.scrollTop = 0;
  }
  mark(); if (old) { toast('前のつづきから'); if (k in g.q) ask(); else { say('前のつづきから'); ready(); } } else { say(`**${o.name}**のお手本を見てみよう。「つぎへ」で1手ずつ進むよ。`); ready(); }
  return () => { alive = false; tok++; bd.destroy(); };
}
