// First start: say hello, try out the board, then how much do you know, and how much per day?
import { h, btn, iconBtn, rich } from './ui.js';
import { S, save } from './store.js';
import { ippo } from './mascot.js';
import { touch } from './tour.js';
import { legalLine } from './support.js';
import { go, back } from './app.js';
// title, note, first lesson, first opponent, helpers switched on
const LV = [['まったくはじめて', '駒の名前から、ゆっくりはじめる', 'u1l1', 1, { koma: 'guide', guard: true, danger: true, explain: true }], ['駒の動かし方はわかる', '王手と詰みからスタート', 'u3l1', 2, { guard: true, explain: true }], ['何度か対局したことがある', '序盤の流れ・囲い・戦法から', 'u5l1', 4], ['ルールは完璧。もっと勝ちたい', '手筋と終盤をきたえる', 'u8l1', 8]];
export function render(root) {
  let from = null, reco = 1, help = null, clean = null; const again = !!S.start, stop = () => { clean?.(); clean = null; }, top = () => { root.parentElement.scrollTop = 0; };
  const p1 = () => root.replaceChildren(h('div.wel', ippo('joy'), h('h1', '歩み将棋へ、ようこそ！'), h('p', 'ぼくは歩の「いっぽ」。いつか', h('span.nb', '「と金」'), 'になるのが夢なんだ。いっしょに一歩ずつ強くなろう！'), S.known && h('p.card.small', '前の版でやった対局や、解いた詰将棋は引きついだよ。'), btn('はじめる', () => { stop(); clean = touch(root, p2); }, 'pri w'), h('p.sub.small.w1', 'まずは30秒、駒を動かしてみよう'), legalLine('「はじめる」を押すと、')));
  const p2 = () => { stop(); root.replaceChildren(again && h('header.top', iconBtn('back', 'もどる', () => back('set'))), h('div.wel', h('div.say', ippo('think'), h('div.bub', '将棋のこと、どれくらい知ってる？')), LV.map(([t, d, f, r, hp]) => h('button.card', { type: 'button', onclick: () => { from = f; reco = r; help = hp; p3(); } }, h('b', t), h('div.sub.small', d))), h('p.sub.small.ctr.mt', 'あとから、どのレッスンでも自由にえらべるよ。'))); top(); };
  const p3 = () => { root.replaceChildren(again && h('header.top', iconBtn('back', 'もどる', p2)), h('div.wel', h('div.say', ippo('smile'), h('div.bub', rich('1日にどれくらいやる？ 少しでも、毎日続けるのがいちばん！' + (help && help.koma ? '\n（対局では、駒に**動き方の印**をつけておくね。設定でいつでも変えられるよ）' : '')))), [[1, '1日1レッスン', '3分くらい。むりなく続ける'], [2, '1日2レッスン', '6分くらい。着実に強くなる'], [3, '1日3レッスン', '10分くらい。どんどん進む']].map(([n, t, d]) => h('button.card', { type: 'button', onclick: () => { S.goal = n; if (!again) (S.tips ||= {}).tabs = 0; if (help && !S.start && !S.known) Object.assign(S.set, help); if (!S.start) window.ippoCount?.('start'); S.start = { from, at: Date.now() }; S.reco = reco; save(true); go(from === 'u1l1' ? 'lesson-u1l1' : 'learn', true); } }, h('b', t), h('div.sub.small', d))))); top(); };
  again ? p2() : p1(); return stop;
}
