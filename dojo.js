// "勝ちきり道場": start from a winning position and play it out. And "符号ゲーム": find the square quickly.
import { h, btn, iconBtn, icon, rich, head, pick, wait } from './ui.js';
import { S, save, gain } from './store.js';
import { Board, mini } from './board.js';
import { ippo } from './mascot.js';
import { fromSfen, sqName } from './rules.js';
import { DOJO } from './puzzles.js';
import { newGame } from './play.js';
import { go, back } from './app.js';
export const RANK = [['寄せ', '玉を追いつめて、詰ますところまで'], ['大きくリード', '駒の差を生かして、安全に勝つ'], ['はっきり有利', '有利を広げてから、玉に迫る'], ['少し有利', 'ここから勝てたら本物の実力']];
export const beaten = () => Object.keys(S.dojo || {}).length;
export const dojoLevel = () => Math.min(18, Math.max(5, (S.reco || 1) + 3));
export function render(root, arg, name) {
  if (name === 'coord') return coord(root);
  root.append(head('勝ちきり道場', () => back('quiz')), h('div.say', ippo('smile'), h('div.bub', rich(`有利な局面から始めて、**勝つまで**指しきる練習だよ。「勝っていたのに逆転された…」がなくなる！\n相手は、いまのあなたに合わせた**Lv.${dojoLevel()}**。`))));
  RANK.forEach(([t, d], r) => { const list = DOJO.map((x, i) => [x, i]).filter(([x]) => x[1] === r); if (!list.length) return; const n = list.filter(([, i]) => S.dojo && S.dojo[i]).length;
    root.append(h('section.sc2', h('div.row', h('h2.gr', `${'★'.repeat(r + 1)} ${t}`), h('small.sub', `${n}／${list.length}`)), h('p.small.sub', d), h('div.djs', list.map(([x, i], k) => h('button.card', { type: 'button', class: S.dojo && S.dojo[i] ? 'dn' : '', 'aria-label': `${t} ${k + 1}`, onclick: () => newGame({ level: dojoLevel(), side: '0', base: x[0], dojo: i }) }, mini(fromSfen(x[0])), h('b', S.dojo && S.dojo[i] ? icon('check') : '', k + 1)))))); });
}
function coord(root) {
  let alive = true, n = 0, miss = 0, end = 0, timer = 0, ans = -1, bd = null; const info = h('div.rinfo'), body = h('div.les.in'), foot = h('div.foot'); root.append(h('header.ltop', iconBtn('close', 'やめる', () => back('quiz')), h('h1', '符号ゲーム')), info, body, foot);
  const board0 = 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1';
  const intro = () => { bd = new Board({ trays: false, coords: true, quiet: true }); bd.show(fromSfen(board0)); bd.mark([[47, 'hi']]); body.replaceChildren(h('div.say', ippo('joy'), h('div.bub', rich('**60秒**で、何マス見つけられるかな？\n「７六」なら、右から7列目・上から6段目。符号が読めると、解説や棋譜がすらすら分かるよ。'))), S.coord ? h('p.card.ctr', '最高記録 ', h('b', S.coord + 'マス')) : '', bd.el); foot.replaceChildren(btn('スタート！', start, 'red w')); };
  const tick = () => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)); info.replaceChildren(h('b', `${s}`), h('span', `${n}マス`), h('em', miss ? `ミス ${miss}` : '')); if (!s) finish(); };
  function start() { n = miss = 0; end = Date.now() + 60000; bd?.destroy(); bd = new Board({ trays: false, coords: true, quiet: true, onTap: tap }); bd.show(fromSfen(board0)); body.className = 'les'; const q = h('p.qq.ctr.cq'); body.replaceChildren(q, bd.el); foot.replaceChildren(h('p.sub.ctr', 'そのマスをタップ')); timer = setInterval(tick, 200); tick(); ask(); }
  function ask() { let x; do x = Math.random() * 81 | 0; while (x === ans); ans = x; body.querySelector('.cq').textContent = sqName(x); }
  async function tap(i) { if (!timer) return; bd.clear(); if (i === ans) { n++; bd.mark([[i, 'ok']]); ask(); } else { miss++; bd.mark([[i, 'ng'], [ans, 'hi']]); end -= 1000; } tick(); }
  function finish() { if (!timer) return; clearInterval(timer); timer = 0; bd?.destroy(); const best = n > (S.coord || 0); if (best) S.coord = n; if (n >= 5) gain(Math.min(20, n), 'q', 1); save(true); info.replaceChildren(); body.replaceChildren(h('div.fin', ippo(n ? 'joy' : 'smile'), h('h1', n ? `${n}マス！` : 'おしい！ もう一回！'), h('p', best ? '新記録！' : `最高記録は${S.coord || 0}マス`), h('p.sub', n < 12 ? 'まずは「7六」「2六」「8四」など、よく出るマスからおぼえよう。' : n < 25 ? 'いい調子！ もう棋譜が読めるね。' : 'すごい！ 符号はもう完ぺき。'))); foot.replaceChildren(h('div.row', btn('おわる', () => back('quiz'), 'gr sub'), btn('もう一回', start, 'gr red'))); }
  intro(); return () => { alive = false; clearInterval(timer); timer = 0; bd?.destroy(); };
}
