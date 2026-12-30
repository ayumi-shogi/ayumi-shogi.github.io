// Stamps in the encyclopedia: a castle, trick or mating shape used in a real game is marked there. Also the challenge of the day.
import { h, icon, rich, today } from './ui.js';
import { S, save, gain } from './store.js';
import { fromSfen } from './rules.js';
import { harvest } from './motif.js';
import * as A from './analysis.js';
import { CASTLES, TESUJI, MATES } from './zukan.js';
const all = () => [...CASTLES, ...TESUJI, ...MATES], entry = id => all().find(x => x.id === id), tabOf = id => CASTLES.some(x => x.id === id) ? 'kakoi' : TESUJI.some(x => x.id === id) ? 'tesuji' : 'tsumi';
export const used = id => (S.col || {})[id] || 0, total = () => all().length, stamped = () => all().filter(x => used(x.id)).length;
export const seal = () => h('i.seal', { 'aria-hidden': 'true' }, '実戦');
export const line = id => used(id) ? h('p.stl', seal(), h('span', `実戦で${used(id)}回つかったよ`)) : h('p.stl.no', h('span', tabOf(id) === 'tsumi' ? 'AIとの対局をこの形で勝つと、スタンプがもらえるよ。' : 'AIとの対局で使うと、スタンプがもらえるよ。'));
// one thing a day to try in a game, easy ones first, until everything has a stamp
const ORDER = 'funa mino tataki tare yagura head awase kani fundoshi juji oute keitou hidari side gan soko furiana ibiana dengaku naka shoulder rook wari silver ikken taka kan tail bishop tsugi knight sac spear open'.split(' ');
export function quest() {
  if (S.quest && S.quest.d === today() && entry(S.quest.id)) return S.quest; const n = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), left = ORDER.filter(id => !used(id)), L = left.length ? left.slice(0, 4) : ORDER; S.quest = { d: today(), id: L[n % L.length], ok: 0 }; save(); return S.quest;
}
export function questText(q = quest()) { const n = `**${entry(q.id).name}**`, t = tabOf(q.id); return t === 'kakoi' ? `対局で、${n}を組もう` : t === 'tesuji' ? `対局で、${n}を使ってみよう` : `${n}の形で、詰まして勝とう`; }
export const questCard = go => { const q = quest(); return h('button', { type: 'button', class: 'card dr qst' + (q.ok ? ' ok' : ''), onclick: () => go(`zukan-${tabOf(q.id)}_${q.id}`) }, icon(q.ok ? 'check' : 'flag'), h('div', h('small', q.ok ? '今日のチャレンジ　達成！' : '今日のチャレンジ'), rich(questText(q), 'b')), icon('next')); };
// gives the stamps of one game and shows them in box. look(k) = the engine's view of the position before move k
export async function collect(g, me, base, box, look) {
  const { list, states } = harvest(fromSfen(base), g.moves, me), had = g.col ||= [], T = {}, view = look || (k => A.view(states[k], 60000, 1)); const grid = h('div.stg'); let n = 0, wait = null;
  const put = e => { if (!box.firstChild) box.append(h('h3', 'この対局で使えた形'), grid); grid.append(e); }, chip = (id, fresh, q) => h('div', { class: 'stc' + (fresh ? ' new' : '') }, seal(), h('span', h('b', entry(id).name), h('small', q ? 'チャレンジ達成！' : fresh ? 'はじめて！' : `実戦で${used(id)}回`)));
  for (const id of had) if (entry(id)) put(chip(id));
  const give = id => { if (had.includes(id) || !entry(id)) return; had.push(id); const c = S.col ||= {}, fresh = !c[id], q = quest(), hit = q.id === id && !q.ok; c[id] = (c[id] || 0) + 1; if (hit) { q.ok = 1; S.qn = (S.qn || 0) + 1; } if (fresh || hit) gain((fresh ? 5 : 0) + (hit ? 20 : 0)); save(true); put(chip(id, fresh, hit)); };
  for (const x of list) if (x.sure) give(x.id); else if (!had.includes(x.id)) (T[x.id] ||= []).push(x.k);
  const todo = Object.entries(T); if (!todo.length) return had; if (!look) box.append(wait = h('p.small.sub', 'うまい手がなかったか、しらべ中…'));
  try { for (const [id, ks] of todo) for (const k of ks.slice(0, 3)) { if (!look && ++n > 9) break; const a = await view(k), b = await view(k + 1), c = A.grade(a, b, typeof g.moves[k] === 'string' ? g.moves[k] : ''); if (c && c !== 'bad' && c !== 'awful') { give(id); break; } } } finally { wait && wait.remove(); } return had;
}
