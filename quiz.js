// "問題": mate problems, next-move problems, brinkmate, timed rush, review.
import { h, btn, icon, today } from './ui.js';
import { S, save, srsDue, peek } from './store.js';
import { mini } from './board.js';
import { fromSfen, setup } from './rules.js';
import { MATE, OLD, BRINK, TACT, DOJO } from './puzzles.js';
import { GUARD } from './guards.js';
import { TRICK } from './tricks.js';
import { beaten } from './dojo.js';
import { go } from './app.js';
export const SETS = { m1: ['1手詰', '1手で玉を詰ます。詰みの形をおぼえる', () => MATE[1].length], m3: ['3手詰', '自分→相手→自分の3手を読む', () => MATE[3].length], m5: ['5手詰', '読みの力がぐんとのびる', () => MATE[5].length], t: ['次の一手', '実戦の形から、いちばん得な手をさがす', () => TACT.length], k: ['手筋', '両取りやたたきの歩など、「うまい手」の形をさがす', () => TRICK.length], d: ['守りの一手', '詰まされそうな玉を助ける。負けにくくなる', () => GUARD.length], b: ['必至問題', '受けがなくなる「静かな一手」', () => BRINK.length] };
export const solvedIn = k => Object.keys(S.solved).filter(x => x.startsWith(k + '-')).length;
export const nextIn = k => { const n = SETS[k][2](); for (let i = 0; i < n; i++) if (!S.solved[`${k}-${i}`]) return i; return Math.random() * n | 0; };
// the problem of the day: mates, next moves and defences take turns, close to the player's own strength; it stays the same all day
export function dailyId() {
  if (S.pick && S.pick.d === today()) return S.pick.id; const d = new Date(), n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5), r = S.rate.r, near = (k, rate) => { const L = SETS[k][2](), a = Array.from({ length: L }, (_, i) => i).filter(i => !S.solved[`${k}-${i}`]).sort((x, y) => Math.abs(rate(x) - r) - Math.abs(rate(y) - r)).slice(0, 30); return a.length ? `${k}-${a[n * 37 % a.length]}` : null; }; let id = null;
  if (n % 5 === 1) id = near('t', i => TACT[i].r || 900); else if (n % 5 === 3) id = near('d', i => GUARD[i][3]); else if (n % 5 === 4) id = near('k', i => TRICK[i][3]);
  if (!id) { const [k, lo, hi] = r < 560 ? ['m1', 0, .5] : r < 760 ? ['m1', .4, 1] : r < 1050 ? ['m3', 0, .6] : ['m3', .4, 1], c = SETS[k][2](); id = `${k}-${Math.floor(c * lo + (n * 37) % Math.max(1, c * (hi - lo)))}`; }
  S.pick = { d: today(), id }; save(); return id;
}
const board = b => b.includes('/') ? fromSfen(b) : setup(...b.split('|').map(s => s.trim()));
const stOf = id => { const [k, i] = id.split('-'); return k === 't' ? board(TACT[i].b) : fromSfen(k === 'd' ? GUARD[i][0] : k === 'k' ? TRICK[i][0] : MATE[k[1]][i][0]); };
export function render(root) {
  const due = srsDue().length, did = S.daily === today(), id = S.daily === today() && S.dailyId || dailyId(), [k] = id.split('-'), st = stOf(id), old = OLD[1].length + OLD[3].length, od = Object.keys(S.solved).filter(x => x[0] === 'o').length;
  root.append(h('header.top', h('h1', '問題'), h('div.sp'), h('span.tag', `問題の力 ${Math.round(S.rate.r)}`)),
    h('button.card.day', { type: 'button', onclick: () => go('puzzle-daily') }, mini(st), h('div', h('small.sub', '今日の一問'), h('b', SETS[k][0]), h('span', { class: did ? 'okk' : '' }, did ? '正解ずみ。また明日！' : 'まだ解いていないよ'))),
    h('div.two', h('button.card', { type: 'button', class: due ? 'hotc' : '', onclick: () => go('puzzle-srs') }, icon('redo'), h('b', '復習'), h('small', due ? `${due}問たまっているよ` : 'いまはなし')), h('button.card', { type: 'button', onclick: () => go('rush') }, icon('clock'), h('b', '1手詰ラッシュ'), h('small', S.rush ? `最高記録 ${S.rush}問` : '3分で何問とける？')), h('button.card', { type: 'button', onclick: () => go('dojo') }, icon('star'), h('b', '勝ちきり道場'), h('small', '有利から勝つまで ', h('span.nw', `${beaten()}／${DOJO.length}`))), h('button.card', { type: 'button', onclick: () => go('coord') }, icon('play'), h('b', '符号ゲーム'), h('small', S.coord ? `最高記録 ${S.coord}マス` : '60秒でマス探し'))),
    h('button.card.dr', { type: 'button', onclick: () => go('models') }, icon('play'), h('div', h('b', 'お手本の一局'), h('small', '序盤から詰みまで。次の一手を当てながら進む')), icon('next')),
    btn('おまかせで解く', () => go('puzzle-auto'), 'pri w mt', 'quiz'),
    h('h2.mt2', '種類からえらぶ'), h('div.sets', Object.entries(SETS).map(([key, [t, d, n]]) => { const c = solvedIn(key), a = n(); return h('button.card', { type: 'button', onclick: () => go(`puzzle-${key}-${nextIn(key)}`) }, h('div.row', h('b.gr', t), h('small.sub', `${c}／${a}`)), h('small', d), h('div.bar.th', h('i', { style: `width:${c / a * 100}%` }))); }),
      h('button.card', { type: 'button', onclick: () => go('zukan-tsumi') }, h('div.row', h('b.gr', '詰みの形でえらぶ'), icon('next')), h('small', '頭金・腹金・一間龍など、12の形ごとに練習')), od > 0 && h('button.card', { type: 'button', onclick: () => go('puzzle-o1-0') }, h('div.row', h('b.gr', '前の版の詰将棋'), h('small.sub', `${od}／${old}`)), h('small', '最初の版に入っていた50問'))));
}
