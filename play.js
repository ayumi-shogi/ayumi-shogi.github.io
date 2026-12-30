// "対局": choose an opponent and start.
import { h, add, btn, icon, rich, ask, sheet } from './ui.js';
import { S, save } from './store.js';
import { HANDICAPS, fromSfen, apply } from './rules.js';
import { mini } from './board.js';
import { ippo } from './mascot.js';
import { LEVELS, levelName, levelNote } from './levels.js';
import { startOf } from './game.js';
import * as E from './engine.js';
import { OPENINGS, opening } from './openings.js';
import { CAST, castOf, chara } from './chara.js';
import { questCard } from './stamps.js';
import { go, back } from './app.js';
let o = null;
const TG = [['explain', '解説つき（練習モード）', '1手ごとに、良い・悪いの理由とおすすめを表示', '解説'], ['guard', 'うっかり防止', '大事な駒が取られそうな手の前に確認', 'うっかり防止'], ['danger', 'あぶない所を赤で表示', '取られそうな自分の駒に赤い点。動かす先も、駒を損するマスは赤くなる', '赤い印'], ['gauge', '勝ちやすさのバー', 'いまの形勢を%で表示', '勝ちやすさ']];
const HN = { none: 'おたがい全部の駒を使う', '10': '相手は歩と玉だけ' };
// starts a game; c: mode, level, max, sec, side ('0','1','r'), hc, guide. swap = replace the current page in the history
export async function newGame(c, swap) {
  if (S.game && S.game.moves.length > 3 && !await ask('新しい対局をはじめる？', '途中の対局は消えてしまいます。', 'はじめる', 'もどる')) return; c = { mode: 'ai', sec: 10, hc: 'none', side: '0', ...c }; const set = S.set, ai = c.mode === 'ai', human = !ai ? null : c.hc !== 'none' ? 0 : c.side === 'r' ? (Math.random() < .5 ? 0 : 1) : +c.side;
  S.game = { mode: ai ? 'ai' : 'two', level: c.max ? 21 : +c.level, sec: +c.sec, human, hc: c.hc, base: c.base, dojo: c.dojo, foe: c.foe || '', guide: ai && c.guide || null, explain: ai && set.explain, guard: ai && set.guard, danger: set.danger, gauge: set.gauge, flip: ai && human === 1, moves: [], at: Date.now(), ...(ai ? {} : { clk: c.clk || '', autoflip: !!c.spin }) }; save(true); (swap ? back : go)('game');
}
export function render(root) {
  o ||= { foe: '', mode: 'ai', level: Math.min(20, S.reco || 1), max: false, sec: 10, side: '0', hc: 'none' }; const set = S.set, sec = (t, ...k) => h('section.ps', h('h2', t), ...k);
  const seg = (list, val, f) => h('div.seg', { role: 'group' }, list.map(([v, t]) => h('button', { type: 'button', class: String(v) === String(val) ? 'on' : '', 'aria-pressed': String(v) === String(val), onclick: () => { f(v); draw(); } }, t)));
const row = (ic, t, v, f) => h('button', { type: 'button', onclick: f }, icon(ic), h('span', h('b', t), h('small', v)), icon('next')), plans = OPENINGS.filter(x => !x.noguide);
  const choose = (title, note, list, cur, f) => sheet({ title, body: end => h('div', h('p.small.sub', note), h('div.pickl', list.map(([v, t, d]) => h('button', { type: 'button', class: v === cur ? 'on' : '', 'aria-pressed': String(v === cur), onclick: () => { f(v); end(); draw(); } }, h('b', t), d && h('small', d))))) });
  // the opponents in a row: tap one to choose it. A star shows who has been beaten on every level.
  const from = c => { const i = CAST.indexOf(c); return i ? CAST[i - 1].to + 1 : 1; }, lvOf = c => c.to > 20 ? [21] : Array.from({ length: c.to - from(c) + 1 }, (_, i) => from(c) + i), won = l => S.lv[l] && S.lv[l].w > 0;
  const cast = () => { const now = castOf(o.max ? 21 : +o.level), row = h('div.cast', { role: 'group', 'aria-label': '相手のキャラクター' }, CAST.map(c => { const L = lvOf(c), n = L.filter(won).length; return h('button', { type: 'button', class: (c === now ? 'on' : '') + (n === L.length ? ' done' : ''), 'aria-pressed': String(c === now), 'aria-label': `${c.name}（${c.to > 20 ? '本気' : 'Lv.' + L[0] + '〜' + c.to}）`, onclick: () => { o.max = c.to > 20; if (!o.max) o.level = L.find(l => !won(l)) || c.to; draw(); } }, chara(c.id), h('small', c.to > 20 ? '本気' : `${L[0]}〜${c.to}`), n === L.length && h('i', icon('star'))); })); requestAnimationFrame(() => { const b = row.querySelector('.on'); if (b) row.scrollLeft = Math.max(0, b.offsetLeft - row.clientWidth / 2 + b.offsetWidth / 2); }); return row; };
  const start = (x = {}) => newGame({ ...o, guide: set.guide, ...x });
  function resume() { const g = S.game; if (!g) return null; let st = fromSfen(startOf(g)), last = null; try { for (const m of g.moves) { st = apply(st, m); last = m; } } catch { S.game = null; return null; } return h('button.card.rs', { type: 'button', onclick: () => go('game') }, mini(st, last ? [last.to] : [], !!g.flip), h('div', h('b', 'つづきから指す'), h('div.sub.small', `${g.mode === 'ai' ? levelName(g.level) + ' と対局中' : '二人対戦'}　${g.moves.length}手まで`))); }
  function draw() {
    const lv = +o.level, [nm, nt] = levelNote(o.max ? 21 : lv), rec = S.lv[lv], reco = S.reco || 1;
    root.replaceChildren(); add(root, [h('header.top', h('h1', '対局')), resume(),
      h('div.card.rec', h('div.pf', chara(castOf(reco).id)), h('div', h('small.sub', 'おすすめの相手'), h('div.rn', h('b.big', `Lv.${reco}`), h('span', castOf(reco).name))), btn('すぐ対局', () => start({ mode: 'ai', max: false, level: reco, hc: 'none', side: '0' }), 'red', 'play')), questCard(go),
      sec('相手をえらぶ', seg([['ai', 'AI'], ['two', '二人で対戦']], o.mode, v => { o.mode = v; })),
      o.mode === 'ai' ? [h('div.card.lvc', cast(), h('div.lvh', h('div.pf', chara(castOf(o.max ? 21 : lv).id)), h('div', h('b', o.max ? '本気' : ['Lv.', h('span', lv)]), h('em', castOf(o.max ? 21 : lv).name), h('strong', nm), h('small', nt))), h('div.row', h('button.ib.pm', { type: 'button', 'aria-label': 'レベルを下げる', disabled: o.max || lv <= 1, onclick: () => { o.level = lv - 1; draw(); } }, '−'), h('input', { type: 'range', id: 'lv', min: 1, max: 20, value: lv, disabled: o.max, 'aria-label': 'AIのレベル', oninput: e => { const was = castOf(+o.level); o.level = +e.target.value; const [a, b] = levelNote(o.level), q = root.querySelector('.lvh'), c = castOf(+o.level); q.querySelector('b span').textContent = o.level; q.querySelector('strong').textContent = a; q.querySelector('small').textContent = b; if (c !== was) { q.querySelector('.pf').replaceChildren(chara(c.id)); q.querySelector('em').textContent = c.name; } }, onchange: draw }), h('button.ib.pm', { type: 'button', 'aria-label': 'レベルを上げる', disabled: o.max || lv >= 20, onclick: () => { o.level = lv + 1; draw(); } }, '＋')), !o.max && h('p.small.sub.ctr', rec ? `このレベルとの成績　${rec.w}勝 ${rec.l}敗` : '1つ上は、AIどうしだと5回に4回くらい勝つ強さ'), h('button', { type: 'button', class: 'btn w mx' + (o.max ? ' red' : ''), 'aria-pressed': String(o.max), onclick: () => { o.max = !o.max; draw(); } }, o.max ? '最難関「本気」をえらび中' : '最難関「本気」に挑戦'), o.max && h('div.mt', h('small.sub', '1手に考える時間（長いほど強い）'), seg([[5, '5秒'], [10, '10秒'], [30, '30秒'], [60, '60秒']], o.sec, v => { o.sec = v; }))),
        sec('手番', o.hc !== 'none' ? h('p.sub.small', '駒落ちでは、相手（駒が少ないほう）が先に指します。') : seg([['0', '先手'], ['1', '後手'], ['r', 'おまかせ']], o.side, v => { o.side = v; })),
        sec('くわしい設定', h('div.lnks', row('book', '序盤ガイド', set.guide ? opening(set.guide).name : 'なし（えらぶと、次にやることが出るよ）', () => choose('序盤ガイド', 'えらぶと、対局中に「めざす形」と「次の目標」が出ます。', [['', 'なし', '自分の力で指す'], ...plans.map(x => [x.id, x.name, x.who])], set.guide || '', v => { set.guide = v; save(); })),
          !o.max && lv > 1 && lv <= 16 && o.hc === 'none' && row('people', '相手の戦法', o.foe === 'i' ? '居飛車' : o.foe === 'f' ? '振り飛車' : o.foe ? opening(o.foe).name : 'おまかせ', () => choose('相手の戦法', '練習したい相手をえらべます。同じ相手と何度も指すと、対策が身につくよ。', [['', 'おまかせ', 'いろいろな戦法で来る'], ['i', '居飛車', '棒銀・矢倉・雁木のどれか'], ['f', '振り飛車', '四間・中・三間飛車、穴熊のどれか'], ...plans.map(x => [x.id, x.name, x.type])], o.foe, v => { o.foe = v; })),
          row('flag', 'ハンデ', (HANDICAPS.find(x => x.id === o.hc) || HANDICAPS[0]).name.replace('（平手）', ''), () => choose('ハンデ', '相手の駒を減らして始めます。強いレベルに挑戦するときにどうぞ。', HANDICAPS.map(x => [x.id, x.name.replace('（平手）', ''), HN[x.id] || '']), o.hc, v => { o.hc = v; })),
          row('shield', 'お助け機能', TG.filter(([k]) => set[k]).map(([, , , t]) => t).join('・') || 'なし', () => sheet({ title: 'お助け機能', body: () => h('div', TG.map(([k, t, d]) => { const e = h('button', { type: 'button', class: 'tog' + (set[k] ? ' on' : ''), role: 'switch', 'aria-checked': String(!!set[k]), onclick: () => { set[k] = !set[k]; save(); e.classList.toggle('on', set[k]); e.setAttribute('aria-checked', String(set[k])); } }, h('span', t, h('small', d)), h('i')); return e; })), actions: [['とじる', 1, 'pri']] }).then(draw))))] : [h('p.card.small', '1台のスマホを、2人で使って指します。'), sec('持ち時間', seg([['', 'なし'], ['30s', '1手30秒'], ['300', '5分'], ['600', '10分'], ['1200', '20分']], o.clk || '', v => { o.clk = v; }), h('p.small.sub.mt', !o.clk ? '時間を気にせず、ゆっくり指せます。' : o.clk === '30s' ? '1手を30秒以内に指します。時間が切れたら負けです。' : `1人${o.clk / 60}分ずつ。使いきったら負けです。`)),
        sec('そのほか', h('div.lnks', row('flag', 'ハンデ', (HANDICAPS.find(x => x.id === o.hc) || HANDICAPS[0]).name.replace('（平手）', ''), () => choose('ハンデ', '強い人の駒を減らして始めます。駒が少ない人が、先に指します。', HANDICAPS.map(x => [x.id, x.name.replace('（平手）', ''), HN[x.id] || '']), o.hc, v => { o.hc = v; })), row('redo', '1手ごとに盤を回す', o.spin ? 'する（スマホを渡しながら指すとき）' : 'しない（向かい合って指すとき）', () => { o.spin = !o.spin; draw(); })))],
      h('div.go', btn('対局開始', () => start(), 'pri w'))]);
  }
  draw(); if (E.state === 'off') setTimeout(() => E.start().catch(() => {}), 400);
}
