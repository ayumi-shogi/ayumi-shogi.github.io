// The first minute with the app: move, take and drop a piece on a real board, then what the five buttons below are for.
// Shown once, at the very first start; "使い方" on my page brings it back.
import { h, btn, icon, iconBtn, rich, sheet } from './ui.js';
import { S, save } from './store.js';
import { Board } from './board.js';
import { ippo } from './mascot.js';
import { setup, apply, idx } from './rules.js';
import { go, back } from './app.js';

// [tap first (null = the captured piece), then tap here, words before the first tap, words before the second]
const STEPS = [
  ['5g', '5f', 'まずは、動かしてみよう。\nこの**歩**をタップ！', '**みどりの丸**が、進めるマス。\nそこをタップ！'],
  ['5f', '5e', '次は、前の駒を取ろう。\nもう一度、**歩**をタップ！', '**赤いわく**は、取れる駒。\nそこをタップ！'],
  [null, '3g', '取った駒は、下にたまるよ。\nその**駒**をタップ！', '自分の駒として使えるよ。\n**みどりの丸**に置いてみよう！'],
];
const HAND = '<svg viewBox="0 0 100 124"><path d="M28 70V17a11 11 0 0 1 22 0v31c2-5 9-7 14-4 3 2 4 4 5 7 4-4 10-3 13 0 2 2 3 4 3 7 5-1 9 1 10 5 1 2 1 4 1 6v20c0 20-14 31-33 31-15 0-24-6-31-17L9 77c-3-6-1-12 4-14 5-2 11 1 15 7z" fill="#fff" stroke="#2a1a0a" stroke-width="5.500" stroke-linejoin="round"/><path d="M50 48v16M69 51v14M85 58v10" stroke="#2a1a0a" stroke-width="4" stroke-linecap="round" fill="none"/></svg>';

// the three things to try. done() after the last one or when skipped; with close() a cross is shown instead of "skip". Returns a clean-up.
export function touch(root, done, close) {
  let st = setup('P5g s5e'), k = 0, alive = true, busy = false;
  const say = h('div.say', { 'aria-live': 'polite' }), dots = h('div.tdots', { 'aria-hidden': 'true' }, STEPS.map(() => h('i'))), foot = h('div.tfoot'), finger = h('div.finger', { 'aria-hidden': 'true', svg: HAND }), skip = h('button.tskip', { type: 'button', onclick: done }, 'とばす');
  const b = new Board({ trays: true, coords: false, names: ['自分', '相手'], can: s => s === 0, onMove: move });
  const text = (t, mood = 'smile') => say.replaceChildren(ippo(mood), h('div.bub', rich(t)));
  const cell = q => b.cells[b.disp(idx(q))];
  function point(e) { if (!e) return; const r = e.getBoundingClientRect(), o = b.el.getBoundingClientRect(); const x = (r.left + r.width / 2 - o.left) / o.width * 100; finger.style.left = x + '%'; finger.style.top = (r.top + r.height * .54 - o.top) / o.height * 100 + '%'; finger.classList.toggle('l', x > 80); finger.hidden = false; }
  function sync() { if (!alive || busy || k >= STEPS.length) return; const [a, c, t1, t2] = STEPS[k], on = !!b.sel; if (sync.t !== k * 2 + on) { sync.t = k * 2 + on; text(on ? t2 : t1, k && !on ? 'joy' : 'smile'); } point(on ? cell(c) : a ? cell(a) : b.tray(0).querySelector('.hp')); }
  async function move(m) {
    if (k === 2 && !m.drop) return;   // here only the captured piece is to be used
    const nx = apply(st, m); nx.turn = 0; busy = true; finger.hidden = true; if (!await b.play(m, nx) || !alive) return; st = nx; busy = false; k++; [...dots.children].forEach((e, i) => e.classList.toggle('on', i < k)); if (k < STEPS.length) sync(); else end();
  }
  function end() { b.busy = true; skip.style.visibility = 'hidden'; (S.tips ||= {}).touch = 1; save(); text('ばっちり！\n**指でつまんで**動かしてもOK！', 'joy'); foot.replaceChildren(btn('つぎへ', done, 'pri w')); foot.firstChild.focus({ preventScroll: true }); }
  root.replaceChildren(h('div.tour', h('header.ttop', close ? iconBtn('close', 'とじる', close) : h('i.tsp'), dots, close ? h('i.tsp') : skip), say, b.el, foot));
  b.el.append(finger); b.show(st); for (const e of ['click', 'pointerup']) b.el.addEventListener(e, () => setTimeout(sync)); sync();
  return () => { alive = false; b.destroy(); };
}

// explains a bar of buttons: a sheet that leaves the bar itself visible (rows: icon, name, what it does). Tapping the bar closes it.
export function barSheet(title, rows, bar, more) {
  const r = bar.getBoundingClientRect(), low = Math.abs(innerHeight - r.bottom) < 6; let stop; bar.classList.add('show');
  return sheet({ title: low ? title : title.replace('下の', 'この'), cls: 't5', above: low ? r.height : 0, body: end => { stop = () => end(); bar.addEventListener('click', stop, true); return h('div', more, h('ul', rows.filter(Boolean).map(([k, t, d]) => h('li', h('span.tb', icon(k), h('b', t)), rich(d))))); }, actions: [['わかった！', 1, 'pri']] }).then(() => { bar.classList.remove('show'); bar.removeEventListener('click', stop, true); });
}
const TABS = [['learn', '学ぶ', 'レッスン。**まよったら、ここ！**'], ['quiz', '問題', '詰将棋や次の一手で、力だめし'], ['play', '対局', 'AI（Lv.1〜20）や、友だちと指す'], ['log', '記録', '指した対局を、AIと振り返る'], ['me', 'マイページ', '使い方・ルール・図鑑・設定']];
export function tabsTour() { (S.tips ||= {}).tabs = 1; save(); return barSheet('下の5つのボタンで、画面を切りかえるよ', TABS, document.getElementById('nav')); }

export function render(root) { return touch(root, () => { (S.tips ||= {}).tabs = 0; save(); go('learn', true); }, () => back('me')); }
