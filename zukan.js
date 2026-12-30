// "しょうぎ図鑑": castles, tricks, mating shapes and proverbs, each with a board that moves.
import { h, btn, icon, rich, head, sheet, toast } from './ui.js';
import { S } from './store.js';
import { Board, mini } from './board.js';
import { setup, apply, fromUsi, isMate, kingAt } from './rules.js';
import { place } from './lesson.js';
import { PATTERNS } from './patterns.js';
import { TRICKS } from './tricks.js';
import { gloss, SAYINGS } from './words.js';
import { used, seal, line, stamped, total } from './stamps.js';
import { OPENINGS } from './openings.js';
import { castleOf } from './motif.js';
import { newGame } from './play.js';
import { go, back } from './app.js';
// own half of the board; stars: how firm, against attacks from above, from the side, how quickly built
export const CASTLES = [
  { id: 'mino', name: '美濃囲い', yomi: 'みのがこい', side: '振り飛車', b: 'K2h S3h G4i G5h P1f P2g P3g P4g N2i L1i', st: [3, 2, 4, 4], t: '振り飛車の定番。金銀3枚が横につながっているので、飛車や龍の**横からの攻め**に強い。少ない手数で固くなる。', w: '弱点は玉の頭と端。桂馬や角で、3八の銀をはがしてくる攻めに注意。', l: 'lesson-u6l2', lt: '組み方をレッスンで練習' },
  { id: 'taka', name: '高美濃囲い', yomi: 'たかみのがこい', side: '振り飛車', b: 'K2h S3h G4g G4i P1f P2g P3f P4f N2i L1i', st: [4, 3, 3, 3], t: '美濃囲いから、5八の金を**4七へ上げた**形。上からの攻めにも強くなって、右の桂馬も使いやすい。', w: '金が前に出たぶん、いちばん下の段に飛車を打たれる攻めには、少し弱くなる。', l: 'lesson-u6l2', lt: 'まずは美濃囲いから' },
  { id: 'kan', name: '銀冠', yomi: 'ぎんかんむり', side: '振り飛車・居飛車', b: 'K2h S2g G3h G4g P1f P2f P3f P4f N2i L1i', st: [4, 5, 3, 2], t: '玉の頭に銀をのせた、冠（かんむり）みたいな形。**上からの攻め**にとても強く、こちらから玉の頭を攻めることもできる。', w: '手数がかかる。組んでいる途中は、銀が離れてスキができるので注意。', l: '', lt: '' },
  { id: 'furiana', name: '振り飛車穴熊', yomi: 'ふりびしゃあなぐま', side: '振り飛車', b: 'K1i S2h G3i G4h L1h N2i P1g P2g P3g P4g', st: [5, 3, 4, 1], t: '玉がいちばん端にもぐる、とても固い囲い。**王手がかかりにくい**ので、思いきって攻められる。', w: '手数がかかるし、玉の逃げ道がない。端から攻められると、あっという間に負けることも。', l: 'open-ana', lt: '手順を練習する' },
  { id: 'funa', name: '舟囲い', yomi: 'ふながこい', side: '居飛車', b: 'K7h G6i G5h S7i B8h P9g P8g P7f P6g P5g N8i L9i', st: [2, 2, 2, 5], t: '相手が振り飛車のときの、**いちばん早い**囲い。さっと囲って、すぐ攻める作戦に向いている。', w: '固くはないので、長い戦いになると苦しくなりやすい。', l: 'lesson-u6l3', lt: '組み方をレッスンで練習' },
  { id: 'hidari', name: '左美濃', yomi: 'ひだりみの', side: '居飛車', b: 'K8h S7h G6i G5h B7g P9g P8g P7f P6g P5g N8i L9i', st: [3, 2, 4, 3], t: '美濃囲いを左右反対にした形。居飛車でも、美濃囲いの固さが手に入る。', w: '玉の頭（8筋と7筋）から攻められると弱い。', l: '', lt: '' },
  { id: 'ibiana', name: '居飛車穴熊', yomi: 'いびしゃあなぐま', side: '居飛車', b: 'K9i L9h S8h G7i G7h N8i P9g P8g P7f P6g', st: [5, 3, 4, 1], t: '左の端にもぐる穴熊。相手が振り飛車のときに使う、いちばん固い囲い。', w: '完成まで10手以上かかる。組んでいる間に攻められないよう、相手の動きをよく見よう。', l: 'lesson-u6l5', lt: '穴熊のレッスン' },
  { id: 'yagura', name: '矢倉囲い', yomi: 'やぐらがこい', side: '居飛車', b: 'K8h G7h G6g S7g B6h P9g P8g P7f P6f P5f N8i L9i', st: [4, 5, 2, 2], t: '**上からの攻め**をがっちり受け止める、居飛車を代表する囲い。相手も居飛車のときに使う。', w: '横からの攻めと、端からの攻めには弱い。', l: 'lesson-u6l4', lt: '組み方をレッスンで練習' },
  { id: 'kani', name: 'カニ囲い', yomi: 'かにがこい', side: '居飛車', b: 'K6i G7h G5h S6h B8h P9g P8g P7f P6g P5f N8i L9i', st: [2, 3, 2, 4], t: '左右の金が、カニのハサミみたいに見える囲い。**矢倉へ進む途中**の形としてもよく出てくる。', w: '玉が真ん中に近くて、固くはない。早めに攻めるか、矢倉へ進もう。', l: 'open-ya', lt: '矢倉の手順を練習する' },
  { id: 'gan', name: '雁木囲い', yomi: 'がんぎがこい', side: '居飛車', b: 'K6i G7h G5h S6g S4g B7g P9g P8g P7f P6f P5f P4f P3f N8i L9i', st: [2, 4, 2, 3], t: '銀を2枚、横に並べる形。上からの攻めに強く、そのまま**攻めにも移りやすい**。', w: '玉のまわりの駒が少ないので、横から攻められると弱い。', l: 'open-gan', lt: '手順を練習する' },
  { id: 'naka', name: '中住まい', yomi: 'なかずまい', side: '居飛車', b: 'K5h G7h G3h S4h S6h P9g P8g P7f P6g P5g P4g P3f P2g P1g N8i N2i L9i L1i', st: [2, 2, 3, 5], t: '玉を真ん中に置いて、左右の金で広く守る。**飛車や角を打ちこまれるスキ**が少ない。', w: '固さはない。どこから攻められても受ける、バランスの形なので、少しむずかしい。', l: '', lt: '' },
];
const ST = ['固さ', '上に強い', '横に強い', '早く組める'];
export const TESUJI = [
  { id: 'tare', name: '垂れ歩', yomi: 'たれふ', k: 'P', b: 'K8h k6b g5b s4b | P', v: [['P*2d', '敵陣の1つ手前に、歩を打つ。'], ['6b7b', '相手が気づかずに、ほかの手を指すと…'], ['2d2c+', '**と金**の完成！ 歩1枚で、金がつくれた。']], t: '次に成れる場所に、歩をそっと置いておく手筋。取られにくく、放っておくと「と金」になる。', c: '相手の守りがうすい筋に打とう。同じ筋に自分の歩がないか（二歩）も確認。', l: 'lesson-u8l2' },
  { id: 'tataki', name: 'たたきの歩', yomi: 'たたきのふ', k: 'P', b: 'K7i R3i k4a g3b s5b | P', v: [['P*3c', '金のすぐ前に、歩を打つ。'], ['3b3c', '金で取ると…'], ['3i3c+', '飛車で金を取りながら、龍になれた！']], t: '相手の大事な駒の頭に歩を打って、「取るか、逃げるか」をせまる手筋。どちらでも、相手の形がくずれる。', c: '取られたあとに、次の攻めが続くときに使おう。', l: 'lesson-u8l2' },
  { id: 'awase', name: '合わせの歩', yomi: 'あわせのふ', k: 'P', b: 'K7h R2h P3f k5a p2c p3d g4b | P', v: [['P*2d', '相手の歩の前に、歩を打って合わせる。'], ['2c2d', '相手が取ると…'], ['2h2d', '飛車が前に出られた。横にある3四の歩も、次に取れる。']], t: '歩と歩をぶつけて、うしろの駒を前に進める手筋。歩1枚で、飛車や銀の道が開く。', c: '持ち歩が2枚以上あると、使いやすい。', l: 'lesson-u5l3' },
  { id: 'tsugi', name: '継ぎ歩', yomi: 'つぎふ', k: 'P', b: 'K7h R2h k5a g4b p2d | PP', v: [['P*2e', '相手の歩に、下から歩をぶつける。'], ['2d2e', '相手が取ると…'], ['P*2d', 'あいた所に、もう1枚たらす。次に▲2三歩成だ！']], t: '同じ筋に、続けて歩を使う手筋。1枚目で相手の歩を動かして、2枚目で「と金」をねらう。', c: '歩が2枚いる。「継ぎ歩に垂れ歩」と、セットでおぼえよう。', l: 'lesson-u8l2' },
  { id: 'soko', name: '底歩', yomi: 'そこふ', k: 'P', b: 'K2h S3h G5h +r9i k5a | P', v: [['P*5i', '金の真下に、歩を打つ。龍の横の利きが、ぴたりと止まった。']], t: '金の下に歩を打って、横からの攻めを止める手筋。金が歩を守り、歩が金を助ける。', c: '「金底の歩、岩よりも固し」。一段目に龍や飛車を打たれたら、まず思い出そう。', l: 'lesson-u8l3' },
  { id: 'wari', name: '割り打ちの銀', yomi: 'わりうちのぎん', k: 'S', b: 'K5i g5b g3b k8a | S', v: [['S*4a', '2枚の金の、ななめうしろに銀を打つ。'], ['5b5c', '片方が逃げると…'], ['4a3b+', 'もう1枚の金を取れた！']], t: '金の弱点「ななめうしろ」から、2枚いっぺんにねらう手筋。', c: '1マスあけて並んだ金や飛車を見たら、チャンス。', l: 'lesson-u8l1' },
  { id: 'fundoshi', name: 'ふんどしの桂', yomi: 'ふんどしのけい', k: 'N', b: 'K5i g4a s6a k9b | N', v: [['N*5c', '金と銀の、両方にとどく場所へ。'], ['4a4b', '金が逃げると…'], ['5c6a+', '銀を取りながら、成ることもできた！']], t: '桂馬1枚で、2つの駒を同時にねらう両取り。飛びこえて利くので、間に駒を入れて防げない。', c: '同じ段に、1マスあけて並んだ駒をさがそう。', l: 'lesson-u8l1' },
  { id: 'keitou', name: '桂頭の歩', yomi: 'けいとうのふ', k: 'P', b: 'K7i P3e P2f P4f n3c k5a g4b', v: [['3e3d', '桂馬の頭へ、歩を進める。'], ['4b4c', '桂馬は前に進めないので、逃げられない…'], ['3d3c+', '桂馬を取りながら、と金になれた！']], t: '桂馬は、目の前のマスに進めない。その弱点（桂頭）を、歩でねらう手筋。', c: '相手が桂馬を跳ねてきたら、すぐに頭を見よう。自分の桂馬も同じ。', l: 'lesson-u8l4' },
  { id: 'dengaku', name: '田楽刺し', yomi: 'でんがくざし', k: 'L', b: 'K6i b5d r5b k9a | L', v: [['L*5h', '角と飛車が、たてに並んだところへ。'], ['5d4e', '角が逃げると…'], ['5h5b+', 'うしろの飛車が取れた！']], t: 'たてに並んだ2つの駒を、香車でくし刺しにする手筋。おでんの「田楽」みたいだね。', c: '香車は、できるだけ遠く（下のほう）から打とう。', l: 'lesson-u8l4' },
  { id: 'oute', name: '王手飛車', yomi: 'おうてびしゃ', k: 'B', b: 'K5i k5a r8b p5c | B', v: [['B*7c', '玉と飛車の、ななめの線が交わる所へ。'], ['5a4b', '王手なので、玉が逃げるしかない。'], ['7c8b+', '飛車が取れた！']], t: '王手をかけながら、飛車もねらう手。決まれば、とても大きい。', c: '角を手に入れたら、いつも「王手飛車はないか」をさがそう。自分もかけられないように。', l: 'lesson-u8l1' },
  { id: 'juji', name: '十字飛車', yomi: 'じゅうじびしゃ', k: 'R', b: 'K6i G7h R2h P3f k5a g5b p2d b2b s7d', v: [['2h2d', '歩を取りながら、前へ。たての角と、横の銀を同時にねらう。'], ['2b3c', '角が逃げると…'], ['2d7d', '横の銀が取れた！']], t: '飛車のたてと横の利きで、2つの駒を同時にねらう手筋。', c: '飛車先の歩を交換したときに、よく出てくる。横にいる駒をチェック！', l: 'lesson-u8l1' },
];
export const MATES = [
  { id: 'head', name: '頭金', yomi: 'あたまきん', b: 'k5a P5c K9i | G', v: [['G*5b', '玉の真ん前に、歩の応援つきで金。逃げ道がぜんぶ消えた。']], t: '玉の頭（真ん前）に金を打つ形。**いちばんよく出る**、基本中の基本。応援する駒は、歩でも銀でも角でもいい。' },
  { id: 'side', name: '腹金', yomi: 'はらきん', b: '8k/8l/6N2/9/9/9/9/9/9 b G - 1', v: [['G*2a', '玉の真横に金。桂馬が応援しているので、取れない。']], t: '玉の横（腹）に金を打つ形。玉が端や、いちばん奥の段にいるときによくきまる。' },
  { id: 'shoulder', name: 'ななめの金', yomi: 'ななめのきん', b: '9/7gl/8k/9/7P1/9/9/9/9 b G - 1', v: [['G*2d', '玉のななめ前に金。端の玉は、逃げる場所が少ない。']], t: '玉のななめに金を打つ形。端の玉は逃げ道が少ないので、ななめからでも詰む。' },
  { id: 'tail', name: '尻金', yomi: 'しりきん', b: '3G5/1rk6/1ppp5/9/9/9/9/9/9 b G - 1', v: [['G*7a', '玉のうしろから金。自分の駒がじゃまで、前へ逃げられない。']], t: '玉のうしろから金を打つ形。前に逃げ出そうとする玉を、つかまえる。' },
  { id: 'silver', name: '銀のとどめ', yomi: 'ぎんのとどめ', b: '4k4/3s5/5+N3/9/9/9/9/9/9 b S - 1', v: [['S*5b', '銀は、ななめうしろにも利く。逃げ道をしっかりふさいだ。']], t: '銀は**ななめうしろ**に利くのが強み。金ではとどかない逃げ道をふさいで、詰ます。' },
  { id: 'knight', name: '桂馬のとどめ', yomi: 'けいまのとどめ', b: '3gkl+R2/3sr4/9/9/9/9/9/9/9 b N - 1', v: [['N*4c', '自分の駒にかこまれた玉へ、桂馬がひとっ飛び。']], t: '桂馬の王手は、**間に駒を入れて防げない**。まわりが自分の駒でいっぱいの玉に、よくきく。' },
  { id: 'ikken', name: '一間龍', yomi: 'いっけんりゅう', b: 'k5a n4a s6a +R3a P6c K9i | G', v: [['G*4b', '龍が応援しているので、この金は取れない。']], t: '龍が、玉から**1マスあけて**にらんでいる形。まわりに金や銀を打つと、龍の応援つきで決まる。終盤でいちばん頼れる形。' },
  { id: 'rook', name: '龍のとどめ', yomi: 'りゅうのとどめ', b: '6+R2/8k/9/6N2/9/9/9/9/9 b - 1', v: [['3a2b', '龍を玉にぴったりつけて、逃げ道をぜんぶ消した。']], t: '龍は、たて・横のぜんぶと、ななめ1マスに利く最強の駒。近づけて、逃げ道をまとめて消そう。' },
  { id: 'bishop', name: '馬のとどめ', yomi: 'うまのとどめ', b: '2B6/k8/9/2N6/9/9/9/9/9 b - 1', v: [['7a8b+', '角が馬になって、たてと横の逃げ道もふさいだ。']], t: '馬は、ななめのぜんぶと、たて・横1マスに利く。端やすみにいる玉に強い。' },
  { id: 'open', name: '両王手', yomi: 'りょうおうて', b: '3kB1+R2/9/2s1G4/9/9/9/9/9/9 b - 1', v: [['5a6b+', '馬と龍、2つの駒から同時に王手！']], t: '1手で**2つの駒から王手**する形。取っても、間に入れても、もう片方が残るので、玉は逃げるしかない。' },
  { id: 'spear', name: '歩と香のとどめ', yomi: 'ふときょうのとどめ', b: 'k1a P1c G2c S3b K9i', v: [['1c1b', '盤の上の歩を、1つ進めて詰み！']], t: '盤の上の歩を**突いて**詰ますのは、OK。反則になるのは、**持ち駒の歩を打って**詰ます「打ち歩詰め」だけ。' },
  { id: 'sac', name: '捨て駒', yomi: 'すてごま', b: '7sk/9/6+L2/7L1/9/9/9/9/9 b S - 1', v: [['S*2b', 'わざと取られる場所へ、銀を打つ。'], ['2a2b', '相手の銀が、取るしかなくて動いた。'], ['2d2b+', '守りがいなくなって、詰み！']], t: 'わざと取らせて、玉を悪い場所へ呼んだり、守りの駒を動かしたりする。3手詰の花形。' },
];

// a board that plays the example when asked, one move at a time
function demo(e) {
  const st0 = place(e.b), hand = [0, 1].some(s => Object.values(st0.hands[s]).some(Boolean)), bd = new Board({ trays: hand || e.v.some(x => x[0][1] === '*'), coords: true, quiet: true, can: () => false, names: ['自分', '相手'], check: false }), cap = h('div.cap', { 'aria-live': 'polite' }), b = btn('動かしてみる', step, 'gold w', 'next'); let st = st0, k = 0, busy = false;
  const first = () => { st = st0; k = 0; bd.stop(); bd.clear(); bd.show(st0); bd.hintMove(fromUsi(e.v[0][0]), 'gold'); cap.textContent = 'しるしの手が、主役だよ。'; b.lastChild.textContent = '動かしてみる'; };
  async function step() { if (busy) return; if (k >= e.v.length) return first(); busy = true; const [u, t] = e.v[k], m = fromUsi(u), nx = apply(st, m); bd.clear(); await bd.play(m, nx, Math.max(300, Math.min(700, S.set.speed || 300))); st = nx; k++; busy = false; cap.replaceChildren(rich(t + (k === e.v.length && isMate(st) && !t.includes('詰み') ? ' **詰み！**' : ''))); b.lastChild.textContent = k < e.v.length ? 'つぎへ' : 'もう一度見る'; }
  first(); return h('div.demo', bd.el, cap, b);
}
const bars = st => h('div.cst', ST.map((t, i) => h('div', h('small', t), h('span', { 'aria-label': `5段階で${st[i]}` }, Array.from({ length: 5 }, (_, k) => h('i', { class: k < st[i] ? 'on' : '' }))))));
const half = b => h('div.goal', mini(setup(b)));
// only the part of the board where something happens, so that the pieces are easy to see
function part(e) {
  const st = place(e.b), at = new Set(); let x = st; for (const [u] of e.v) { const m = fromUsi(u); if (!m.drop) at.add(m.from); at.add(m.to); x = apply(x, m); } const ek = kingAt(st, 1); if (MATES.includes(e) || [...at].some(i => Math.max(Math.abs(i % 9 - ek % 9), Math.abs((i / 9 | 0) - (ek / 9 | 0))) <= 3)) at.add(ek);
  st.board.forEach((p, i) => { if (p && p.t !== 'K' && [...at].some(q => Math.max(Math.abs(q % 9 - i % 9), Math.abs((q / 9 | 0) - (i / 9 | 0))) <= 2)) at.add(i); }); const C = [...at].map(i => i % 9), R = [...at].map(i => i / 9 | 0), c0 = Math.min(...C), c1 = Math.max(...C), r0 = Math.min(...R), r1 = Math.max(...R), n = Math.max(5, c1 - c0 + 1, r1 - r0 + 1), fit = (a, b) => Math.max(0, Math.min(9 - n, Math.round((a + b + 1 - n) / 2)));
  const b = mini(st), w = 100 / n; b.style.cssText = `position:absolute;max-width:none;margin:0;width:${900 / n}%;left:${-fit(c0, c1) * w}%;top:${-fit(r0, r1) * w}%`; return h('div.part', b);
}
export const patList = id => (PATTERNS[id] || TRICKS[id] || '').split(' ').filter(Boolean), patDone = id => patList(id).filter(x => S.solved[x]).length;
function castle(e) { const o = OPENINGS.find(x => !x.noguide && (castleOf(setup(x.goal), 0) || [])[0] === e.id); sheet({ title: e.name, body: h('div', h('p.small.sub', `${e.yomi}　／　${e.side}`), h('div.goal.big', mini(setup(e.b))), line(e.id), bars(e.st), gloss(rich(e.t, 'p')), h('p.warnp', h('b', '気をつけること　'), rich(e.w)), e.l && h('button.btn.w.mt', { type: 'button', onclick: () => go(e.l) }, e.lt), o && h('button.btn.red.w.mt', { type: 'button', onclick: () => newGame({ level: Math.min(20, S.reco || 1), side: '0', guide: o.id }) }, h('span', `ガイドつきで、組みながら対局する（${o.name}）`))), actions: [['とじる', 1, 'pri']] }); }
function trick(e) { sheet({ title: e.name, body: h('div', h('p.small.sub', e.yomi), demo(e), line(e.id), gloss(rich(e.t, 'p')), h('p.warnp', h('b', 'コツ　'), rich(e.c)), patList(e.id).length > 0 && h('button.btn.red.w.mt', { type: 'button', onclick: () => go('puzzle-pat_' + e.id) }, h('span', `この手筋の問題を解く（${patDone(e.id)}／${patList(e.id).length}）`)), h('button.btn.w.mt', { type: 'button', onclick: () => go(e.l) }, '関係するレッスンを見る')), actions: [['とじる', 1, 'pri']] }); }
function mate(e) { const n = patList(e.id).length, d = patDone(e.id); sheet({ title: e.name, body: h('div', h('p.small.sub', e.yomi), demo(e), line(e.id), gloss(rich(e.t, 'p')), h('button.btn.red.w.mt', { type: 'button', onclick: () => go('puzzle-pat_' + e.id) }, h('span', `この形の詰将棋を解く（${d}／${n}）`))), actions: [['とじる', 1, 'pri']] }); }
const TAB = [['kakoi', '囲い'], ['tesuji', '手筋'], ['tsumi', '詰みの形'], ['kakugen', '格言']];
export function render(root, arg) {
  const [t, id] = (arg || 'kakoi').split('_'), tab = TAB.some(x => x[0] === t) ? t : 'kakoi';
  root.append(head('しょうぎ図鑑', () => back('learn')), h('div.seg.zt', { role: 'tablist' }, TAB.map(([k, n]) => h('button', { type: 'button', role: 'tab', class: k === tab ? 'on' : '', 'aria-selected': String(k === tab), onclick: () => go('zukan-' + k, true) }, n))), tab !== 'kakugen' && h('div.stt', seal(), h('span', h('b', `スタンプ ${stamped()}／${total()}`), h('small', 'AIとの対局で使うと、もらえるよ')), h('div.bar.th', h('i', { style: `width:${stamped() / total() * 100}%` }))));
  const card = (e, pic, sub, f) => h('button.card.zk', { type: 'button', onclick: () => f(e), 'aria-label': e.name + (used(e.id) ? '（実戦で使った）' : '') }, pic, h('b', e.name), h('small', sub), used(e.id) > 0 && seal());
  if (tab === 'kakoi') root.append(h('p.small.sub.zl', '囲いは、玉を守るお城。それぞれ、強いところと弱いところがあるよ。'), h('div.zg', CASTLES.map(e => card(e, half(e.b), e.side, castle))));
  if (tab === 'tesuji') root.append(h('p.small.sub.zl', '手筋は、よく出てくる「うまい手」の形。タップすると、盤が動くよ。'), h('div.zg', TESUJI.map(e => card(e, part(e), e.yomi, trick))));
  if (tab === 'tsumi') root.append(h('p.small.sub.zl', '詰みの形をおぼえると、詰将棋も実戦も、ぱっと見えるようになる。形ごとに問題も解けるよ。'), h('div.zg', MATES.map(e => card(e, part(e), `問題 ${patDone(e.id)}／${patList(e.id).length}`, mate))));
  if (tab === 'kakugen') root.append(h('p.small.sub.zl', '昔から伝わる、将棋のコツ。まよったときに思い出そう。'), h('div.wd', SAYINGS.map(s => h('div.card', h('b.sy', s[0]), gloss(rich(s[1], 'p')), h('a', { href: '#lesson-' + s[2] }, '関係するレッスン')))));
  if (id) { const L = { kakoi: [CASTLES, castle], tesuji: [TESUJI, trick], tsumi: [MATES, mate] }[tab], e = L && L[0].find(x => x.id === id); if (e) setTimeout(() => L[1](e), 60); }
}
