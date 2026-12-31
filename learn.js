// "学ぶ": today's menu and the course, drawn as a board the pawn walks across.
import { h, add, icon, btn, rich, sheet, ask, today, head } from './ui.js';
import { S, save, peek, streak, rank } from './store.js';
import { Board, komaEl, mini } from './board.js';
import { ippo } from './mascot.js';
import { COURSE, LESSONS } from './course.js';
import { OPENINGS, opening, DRILLS } from './openings.js';
import { START, setup, fromSfen, fromUsi, apply, idx } from './rules.js';
import { newGame } from './play.js';
import { gloss, saying, showSaying } from './words.js';
import { modelsOf, modelCard } from './model.js';
import { tabsTour } from './tour.js';
import { go } from './app.js';
let back2map = false; export const showMap = () => { back2map = true; };   // after a lesson, scroll to the piece that just promoted
export const isDone = l => !!S.lessons[l.id];
export function current() { const from = Math.max(0, LESSONS.findIndex(l => l.id === (S.start && S.start.from))); return LESSONS.slice(from).find(l => !isDone(l)) || LESSONS.find(l => !isDone(l)) || null; }
const PRO = { P: '+P', L: '+L', N: '+N', S: '+S', B: '+B', R: '+R', '+P': '+P', '+R': '+R', G: 'G', K: 'K' };
export function status() {
  const r = rank(), n = streak(), pc = r.to ? (S.xp - r.from) / (r.to - r.from) * 100 : 100;
  return h('div.stat', h('button.rk', { type: 'button', onclick: () => go('me'), 'aria-label': `いまの位 ${r.name}` }, komaEl(r.t, 0), h('span', h('b', r.name), h('i.xp', h('i', { style: `width:${pc}%` })), h('small', r.to ? `${r.next}まで あと${r.to - S.xp}` : '最高の位！'))), h('div', { class: 'fl' + (n ? ' on' : ''), 'aria-label': `${n}日連続` }, icon('flame'), h('b', n), h('small', '日連続')));
}
export function menu() {
  const d = peek(today()), it = [['learn', 'レッスン', d.l, S.goal, () => { const c = current(); go(c ? 'lesson-' + c.id : 'learn'); }], ['quiz', '問題', d.q, 3, () => go('puzzle-auto')], ['play', ['対局・', h('wbr'), '振り返り'], d.g, 1, () => go('play')]];
  return h('section.menu', h('h2', d.full ? '今日のメニュー、ぜんぶ達成！' : '今日のメニュー'), h('div.mrow', it.map(([ic, t, n, of, f]) => h('button', { type: 'button', class: 'mi' + (n >= of ? ' done' : ''), onclick: f }, icon(n >= of ? 'check' : ic), h('b', t), h('small', `${Math.min(n, of)}／${of}`)))));
}
const tabs = on => h('div.seg.lt', { role: 'group' }, [['learn', 'レッスン'], ['open', '戦法を練習']].map(([k, t]) => h('button', { type: 'button', class: k === on ? 'on' : '', 'aria-pressed': String(k === on), onclick: () => go(k) }, t)));
const goalEl = o => h('div.goal', mini(setup(o.goal)));
// what to do once the shape is ready, shown on the last position of the opening's first line
export function aims(o) {
  let st = fromSfen(START); for (const [u] of o.lines[0].line) st = apply(st, fromUsi(u));
  return h('div.aims', o.aim.map(([t, d, ar]) => { const b = new Board({ trays: false, coords: false, quiet: true, can: () => false }); b.show(st, []); if (ar.length) b.arrows(ar.map(([a, c]) => [a ? idx(a) : null, idx(c), 'gold'])); b.el.classList.add('mini'); return h('div.card', h('h3', t), gloss(h('p.small', d)), ar.length > 0 && b.el); }));
}
const drills = o => DRILLS.filter(d => d.drill === o.id), learnt = o => drills(o).filter(isDone).length;
// three questions that end in one opening
async function advisor() {
  const q = (t, a, b) => sheet({ title: '戦法えらび', body: h('div.say', ippo('think'), h('div.bub', t)), wide: true, actions: [[a, 1, 'sub'], [b, 2, 'sub']] });
  const x = await q('攻めるのと守るの、どっちが好き？', '自分からどんどん攻めたい', '守りを固めてから反撃したい'); if (!x) return; const y = await q('おぼえることは、どのくらいがいい？', '少なくて、すぐ使えるのがいい', 'じっくりおぼえて、長く使いたい'); if (!y) return;
  const z = x === 1 ? await q('どこから攻めたい？', '右側から、まっすぐ', '真ん中から、力強く') : await q('玉の守りは？', '早く固めて、動きやすく', '時間をかけても、いちばん固く'); if (!z) return;
  const id = x === 1 ? (y === 1 ? (z === 1 ? 'bo' : 'naka') : z === 1 ? 'ya' : 'gan') : z === 2 ? 'ana' : y === 1 ? 'shi' : 'san', o = opening(id);
  if (await sheet({ title: `おすすめは「${o.name}」！`, body: h('div', goalEl(o), h('p', rich(o.lead))), actions: [['ほかも見る', 0, 'sub'], ['やってみる', 1, 'pri']] })) go('open-' + id);
}
// "戦法を練習": one card per opening, and a page for each
export function renderOpen(root, id) {
  const o = id && opening(id); if (o) return openPage(root, o);
  root.append(status(), tabs('open'), h('div.say', ippo('smile'), h('div.bub', rich('**戦法**は、序盤の作戦のこと。まずは1つ、好きなものをえらんで、手順を体でおぼえよう。まよったら、下の診断をためしてね。'))), btn('3つの質問で、おすすめを見つける', advisor, 'gold w ad', 'bulb'),
    h('div.ops', OPENINGS.map(x => { const n = learnt(x), all = drills(x).length; return h('button.card.op', { type: 'button', onclick: () => go('open-' + x.id) }, goalEl(x), h('div', h('span.tag', x.type), h('h3', x.name), h('p.small.sub', x.who), h('p.pg', Array.from({ length: all }, (_, i) => h('i', { class: i < n ? 'd' : '' })), n === all ? 'おぼえた！' : `練習 ${n}／${all}`))); })));
}
function openPage(root, o) {
  root.append(head(o.name, () => go('open')), h('div.opg', goalEl(o), h('p.ctr.small.sub', 'めざす形（自分の陣地だけを表示）')), gloss(h('p.big2', rich(o.lead)), 'x'),
    h('section.sc2', h('h2', '手順を練習する'), drills(o).map(d => h('button.card.dr', { type: 'button', onclick: () => go('lesson-' + d.id) }, icon(isDone(d) ? 'check' : 'learn', isDone(d) ? 'ok' : ''), h('div', h('b', d.title), h('small', `${d.line.line.length}手　1回目は矢印つき`)), icon('next')))),
    !o.noguide && h('section.sc2', h('h2', '実戦でためす'), h('p.small', '対局中に「めざす形」と「次の目標」が出るよ。相手が攻めてきたときも教えるから、安心してためせる。'), btn(`${o.name}で対局する`, () => newGame({ level: Math.min(20, S.reco || 1), side: '0', guide: o.id }), 'red w', 'play')),
    modelsOf(o.id).length > 0 && h('section.sc2', h('h2', 'お手本の一局'), h('p.small', '序盤から詰みまで、この戦法で勝つ流れを見よう。大事な場面では、次の一手を当ててね。'), h('div.mdl', modelsOf(o.id).map(modelCard))),
    h('section.sc2', h('h2', '形ができたら、次のねらい'), aims(o)),
    h('section.sc2.two', h('div.card', h('h3', 'いいところ'), gloss(h('ul.note', o.plus.map(t => rich(t, 'li'))))), h('div.card', h('h3', '気をつけること'), gloss(h('ul.note', o.care.map(t => rich(t, 'li')))))));
}
export function render(root, arg, name) {
  if (name === 'open') return renderOpen(root, arg);
  const cur = current(), col = [0, 1, 2, 1]; let node = null;
  const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  root.append(status(), tabs('learn'), cur ? h('button.card.nx', { type: 'button', onclick: () => go('lesson-' + cur.id) }, komaEl(cur.k || cur.unit.k, 0), h('div', h('small', Object.keys(S.lessons).length ? 'つぎのレッスン' : 'まずはここから'), h('b', cur.title), h('span', `第${NUM[cur.unit.n - 1]}章　${cur.unit.title}`)), h('i', icon('next'))) : '', menu(), Object.keys(S.lessons).length >= 3 && S.mix !== today() ? h('button.card.dr.mxc', { type: 'button', onclick: () => go('lesson-mix') }, icon('redo'), h('div', h('b', '今日のおさらい'), h('small', '終わったレッスンから6問。忘れたころに、もう一度')), icon('next')) : '', h('div.row.qk', btn('ルール', () => go('rules'), 's gr', 'book'), btn('図鑑', () => go('zukan'), 's gr', 'star'), btn('用語集', () => go('words'), 's gr', 'eye')), (s => h('button.sy1', { type: 'button', onclick: () => showSaying(s) }, h('small', '今日の格言'), h('b', s[0]), icon('next')))(saying()));
  if (!cur) root.append(h('div.say', ippo('joy', true), h('div.bub', '全レッスンをクリア！ 好きなレッスンは何度でもできるよ。')));
  for (const u of COURSE) {
    const n = u.lessons.filter(isDone).length, all = n === u.lessons.length, H = 78, ls = u.lessons;
    const path = ls.slice(1).map((l, i) => { const a = col[i % 4], b = col[(i + 1) % 4]; return `<line x1="${a * 20 + 10}%" y1="${i * H + H / 2}" x2="${b * 20 + 10}%" y2="${(i + 1) * H + H / 2}" class="${isDone(ls[i]) ? 'd' : ''}"/>`; }).join('');
    root.append(h('section', { class: 'unit' + (all ? ' all' : ''), id: u.id }, h('header', komaEl(all ? PRO[u.k] : u.k, 0), h('div.gr', h('small', `第${NUM[u.n - 1]}章　${n}／${ls.length}`), h('h2', u.title), h('p', u.lead)), h('button.ib', { type: 'button', 'aria-label': `${u.title}のまとめノート`, onclick: () => sheet({ title: u.title + ' まとめ', body: h('ul.note', u.note.map(t => rich(t, 'li'))), actions: [['とじる', 1, 'pri']] }) }, icon('book'))),
      h('div.path', { style: `height:${ls.length * H}px` }, h('div', { class: 'trail', svg: `<svg width="100%" height="100%" aria-hidden="true">${path}</svg>` }), ls.map((l, i) => { const d = isDone(l), c = l === cur, c0 = col[i % 4]; const b = h('button', { type: 'button', class: 'ln' + (d ? ' d' : c ? ' c' : ' x'), style: `top:${i * H}px;--c:${c0}`, onclick: async () => { if (d || c || await ask(l.title, 'まだ前のレッスンが残っているよ。先にこれをやってみる？', 'はじめる', 'もどる')) go('lesson-' + l.id); } },
        h('span.nd', komaEl(d ? PRO[l.k || u.k] : l.k || u.k, 0), d && h('i.ck', icon('check')), c && h('i.ring')), h('span.lb', h('b', l.title), c && h('small', S.lessons[l.id] ? '' : 'つぎはここ！'), d && S.lessons[l.id].best === 0 && h('small.pf', 'ノーミス'))); if (c) node = b; return b; }))));
  }
  if (node && back2map) setTimeout(() => { const m = root.parentElement, r = node.getBoundingClientRect(); if (r.top > innerHeight * .7) m.scrollTo({ top: m.scrollTop + r.top - innerHeight * .42 }); }, 30);
  back2map = false; if (S.tips && S.tips.tabs === 0) setTimeout(() => { if (root.isConnected && S.tips.tabs === 0) tabsTour(); }, 250);
}
