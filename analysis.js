// Turns engine output and the look of the board into words a beginner can use.
import { h, rich, icon } from './ui.js';
import { LONG, NAME, VALUE, HAND_ORDER, STEPS, targets, attackers, loose, exchange, legalMoves, apply, inCheck, kingAt, toUsi, fromUsi, toSfen, notation, rel, sqName, kingCapture, isMate, PROMOTABLE } from './rules.js';
import { mates1 } from './tsume.js';
import { gloss } from './words.js';
import * as E from './engine.js';
import { OPENINGS, opening, progress } from './openings.js';
import { castleOf, trick } from './motif.js';
const G = new Set(['G', '+P', '+L', '+N', '+S']), dist = (a, b) => Math.max(Math.abs(a % 9 - b % 9), Math.abs((a / 9 | 0) - (b / 9 | 0)));

export const castle = (st, s) => (castleOf(st, s) || [])[1];

// what a move without any direct threat is good for
function quiet(before, m, after) {
  const s = before.turn, o = 1 - s, A = after.board, B = before.board, p = m.drop || B[m.from].t, fwd = s ? 1 : -1, k = kingAt(after, s), ek = kingAt(after, o), up = !m.drop && rel(m.to, s) < rel(m.from, s), down = !m.drop && rel(m.to, s) > rel(m.from, s), near = (X, i) => X.reduce((n, q, j) => q && q.s === o && !'KPLN'.includes(q.t) ? Math.min(n, dist(i, j)) : n, 9), n = LONG[p];
  const front = A[m.to + 9 * fwd], big = p.replace('+', '');
  if (p === 'P') return front && front.s === o && front.t === 'P' ? '歩と歩をぶつけて、**戦いを始める**手です。相手が取れば取り返して、こちらの駒が前に出られます。' : rel(m.to, s) <= 4 ? '歩を前に進めて、相手の陣地に**圧力**をかけます。相手の駒が動ける場所をせばめる手です。' : '歩を1つ進めて、うしろの駒が動ける場所を広げます。';
  if (p === 'L') return k >= 0 && Math.abs(k % 9 - m.to % 9) <= 2 && rel(k, s) >= 7 ? '香車を上げて、玉のまわりの形を変えます。**穴熊**にもぐる準備にもなる手です。' : '香車を1つ上げて、角や桂馬にねらわれにくい位置に置きます。';
  if (p === 'K') return near(A, m.to) > near(B, m.from) ? '玉を相手の攻め駒から遠ざける**早逃げ**です。王手される前に、安全な場所へ移ります。' : k >= 0 && A.filter((q, i) => q && q.s === s && 'GS'.includes(q.t) && dist(i, k) <= 1).length > B.filter((q, i) => q && q.s === s && 'GS'.includes(q.t) && dist(i, m.from) <= 1).length ? '玉を金銀のそばに寄せて、守りを固めます。' : '玉の位置を直して、詰まされにくくします。';
  if (big === 'R') return down && rel(m.to, s) >= 7 ? `${n}を引いて、自分の陣地を守ります。` : up ? `${n}を前に出して、攻めの位置につけます。` : rel(m.to, s) === 8 ? '飛車をいちばん下の段に置いて、横に広く利かせます。相手の飛車や角の打ちこみを防げます。' : `${n}を横に動かして、攻める場所を変えます。`;
  if (big === 'B') return rel(m.to, s) <= 5 ? `${n}を広い場所に出して、遠くまでにらみを利かせます。` : `${n}の向きを変えて、守りに使ったり、別の方向をねらったりします。`;
  if (G.has(p) || p === 'S') return ek >= 0 && dist(m.to, ek) <= 3 && !m.drop && dist(m.to, ek) < dist(m.from, ek) ? `${n}を相手の玉に近づけて、寄せに加えます。` : k >= 0 && !m.drop && dist(m.to, k) < dist(m.from, k) ? `${n}を玉のほうに寄せて、守りを固めます。` : down ? `${n}を引いて、守りにもどします。前に出すぎた駒を、いったん立て直す手です。` : up ? (rel(m.to, s) <= 5 ? `${n}を前に出して、相手の駒に圧力をかけます。` : `${n}を上げて、ほかの駒とつながりやすくします。まだ働いていない駒を使う手です。`) : `${n}の位置をずらして、陣形のすき間をうめます。`;
  if (p === 'N') return '桂馬を跳ねて、攻めに使います。後ろには戻れないので、タイミングが大事な手です。';
  return 'すぐに駒の損得はない、様子を見る手です。形をととのえて、相手の出方を見ます。';
}

// a dropped piece that does not attack anything loose right now
function dropWhy(p, r, front, o) {
  const n = LONG[p], own = r >= 6, deep = r <= 2;
  if (p === 'P') return front && front.s === o ? (front.t === 'P' ? '歩を打って、相手の歩にぶつけます。取り合いになれば、うしろの駒が前に出られます。' : `相手の${LONG[front.t]}の**頭に歩を打って**、取るか逃げるかをせまります。`) : own ? '自分の陣地に歩を打って、すき間をうめます。いちばん安い駒で受けるのが、上手な守り方です。' : '歩を打って、攻めの足がかりを作ります。歩が1枚前にあるだけで、うしろの駒が進みやすくなります。';
  if (p === 'L') return '香車を打って、たての列ににらみを利かせます。';
  if (p === 'N') return own ? '桂馬を打って、2つ先のマスを守ります。' : '桂馬を打って、2つ先へのジャンプをねらいます。';
  if (p === 'R' || p === 'B') return own ? `自分の陣地に${n}を打って、守りながら遠くもねらいます。` : deep ? `相手の陣地に${n}を打ちこんで、内側から攻めます。次に成れば、もっと強くなります。` : `${n}を打って、遠くまでにらみを利かせます。`;
  return own ? `自分の陣地に${n}を打って、守りを固めます。` : deep ? `相手の陣地に${n}を打ちこんで、攻めの足がかりを作ります。` : `${n}を打って、前線の戦力を増やします。`;
}

// Reasons for one move, in order of importance. mine = the reader plays it.
export function facts(before, m, after, prevTo, mine, ply = 99) {
  const s = before.turn, o = 1 - s, out = [], p = m.drop || before.board[m.from].t, np = after.board[m.to].t, got = before.board[m.to], n = t => LONG[t], foe = mine ? '相手の' : 'あなたの', own = mine ? '自分の' : '相手の';
  const fwd = s ? 1 : -1, was = inCheck(before, s), check = inCheck(after, o), k = kingAt(after, s), ek = kingAt(after, o), early = ply < 40, B = before.board, A = after.board, safe = !loose(A, m.to);
  const small = /^\+[PLNS]$/.test(p) ? p[1] : '';   // a promoted small piece turns back when it is taken
  if (inCheck(after, s)) return [mine ? `${was ? '王手が、まだ**防げていません**。' : '玉の守りが外れて、相手の駒が**玉にとどく**ようになります。'}` : `${was ? '王手を防げていません。' : '玉の守りが外れました。'}あなたの駒が、相手の玉にとどいています。`];   // the king can be taken: nothing else matters
  const chk = was && got && targets(B, m.to).includes(kingAt(before, s));
  if (was) out.push(p === 'K' ? (chk ? `王手してきた${n(got.t)}を、玉で取ってしまいます。` : '王手から玉を逃がします。') : chk ? `王手してきた${n(got.t)}を取って、王手を消します。いちばん得な防ぎ方です。` : '玉との間に駒を入れて、王手を防ぎます。');
  if (got && !(chk && p === 'K')) out.push(m.to === prevTo && before.got !== '' ? `直前に取られた地点を取り返して、${foe}${n(got.t)}を持ち駒にします。取られっぱなしにしないのが大事です。` : safe ? `${foe}${n(got.t)}を**タダで**取ります。取り返されないので、まるまる得です。` : small && VALUE[got.t] > VALUE[small] ? `${n(p)}で${foe}${n(got.t)}を取ります。取り返されても、${n(p)}は**もともと${n(small)}**なので得です。` : VALUE[got.t] > VALUE[p] ? `${n(p)}で${foe}${n(got.t)}を取ります。取り返されても、価値の高い駒が手に入るので得です。` : Math.abs(VALUE[got.t] - VALUE[p]) <= 1 ? `${foe}${n(got.t)}を取ります。取り返されるので、**${got.t === p ? n(p) + 'どうし' : `${n(got.t)}と${n(p)}`}の交換**になります。` : `${foe}${n(got.t)}を取ります。取った駒は持ち駒になり、好きな場所で使えます。`);
  const tk = trick(before, m, after, prevTo, foe); if (check && isMate(after)) return [...out, '**詰み**です。どこにも逃げられません。']; if (tk && !was) out.unshift(tk.t); if (check) out.push('**王手**です。受ける側は対応するしかないので、主導権をにぎれます。');
  if (m.promote) out.push(`${n(p)}が成って**${n(np)}**になります。${p === 'R' || p === 'B' ? '動ける方向が増えて、敵陣で大あばれできます。' : '金と同じ動きになり、玉に迫る力がぐっと上がります。'}`);
  if (!check && ek >= 0) { const pass = { ...after, turn: s }; if (!inCheck(after, o) && dist(m.to, ek) <= 4 && ply > 24 && mates1(pass).length) out.push('次に**詰ますねらい**があります（詰めろ）。'); }
  const hits = targets(A, m.to).filter(i => A[i] && A[i].t !== 'K' && loose(A, i) && attackers(A, i, s).includes(m.to) && !(m.from != null && !m.promote && B[i] && targets(B, m.from).includes(i))).sort((a, b) => VALUE[A[b].t] - VALUE[A[a].t]);
  if (tk && ['oute', 'wari', 'fundoshi', 'juji', 'dengaku', 'keitou'].includes(tk.id)) ; else if (check && hits.length && safe && VALUE[A[hits[0]].t] >= 3) out.push(`王手しながら、${foe}${n(A[hits[0]].t)}もねらっています。玉を逃げると取られてしまう、きびしい手です。`);
  else if (!check && hits.length > 1 && safe && VALUE[A[hits[1]].t] >= 3) out.push(`${foe}${n(A[hits[0]].t)}と${n(A[hits[1]].t)}を同時にねらう**両取り**です。片方しか逃げられません。`);
  else if (!check && hits.length && safe && (VALUE[A[hits[0]].t] >= 3 || !out.length)) out.push(`次に${foe}${n(A[hits[0]].t)}（${sqName(hits[0])}）を取るねらいがあります。`);
  if (!m.drop && p !== 'K' && loose(B, m.from) && safe && m.to !== prevTo && !(got && p === 'P')) out.push(`ねらわれていた${n(p)}を、安全な所へ動かします。`);
  const saved = A.map((q, i) => q && q.s === s && q.t !== 'K' && i !== m.to && B[i] && loose(B, i) && !loose(A, i) ? i : -1).filter(i => i >= 0).sort((a, b) => VALUE[A[b].t] - VALUE[A[a].t]);
  if (saved.length && (VALUE[A[saved[0]].t] >= 3 || !out.length)) out.push(`取られそうだった${n(A[saved[0]].t)}（${sqName(saved[0])}）を守ります。`);
  // a long-range piece of the other side that reached deeper into the mover's camp before this move
  const reach = (X, i) => targets(X, i).filter(q => rel(q, s) >= 6).length, sh = B.findIndex((q, i) => q && q.s === o && A[i] === q && 'RBL'.includes(q.t) && targets(B, i).includes(m.to) && reach(B, i) >= 2 && reach(A, i) < reach(B, i)), shut = sh >= 0 ? B[sh].t : null;
  if (m.drop && !check && !got) { if (ek >= 0 && dist(m.to, ek) <= 2 && (G.has(p) || p === 'S')) out.push(`相手の玉のそばに${n(p)}を打って、逃げ道をせばめます。`); else if (tk) ; else if (shut) out.push(`${n(p)}を打って、相手の${n(shut)}の利きを止めます。自分の陣地に入りこまれるのを防ぐ、大事な受けです。`); else if (k >= 0 && dist(m.to, k) <= 1 && !was) out.push('玉のそばに持ち駒を打って、守りを固めます。'); else if (!hits.length && !was) out.push(dropWhy(p, rel(m.to, s), A[m.to + 9 * fwd], o)); }
  if (!got && !m.drop && !check && !was) {
    const bi = A.findIndex(q => q && q.t === 'B' && q.s === s), cas = castle(after, s);
    if (cas && cas !== castle(before, s)) out.push(`**${cas}**が完成しました。${castleOf(after, s)[3]}`);
    const ri = A.findIndex(q => q && q.t === 'R' && q.s === s), sees = X => { const a = X.findIndex(q => q && q.t === 'B' && q.s === s), b = X.findIndex(q => q && q.t === 'B' && q.s === o); return a >= 0 && b >= 0 && targets(X, a).includes(b); }, file = m.to % 9, nat = s ? 8 - file : file;   // nat: 0 = the player's far left
    const er = A.findIndex(q => q && q.t === 'R' && q.s === o), gq = er >= 0 && early && 'BGS'.includes(p) ? [5, 6].map(r => (s ? 8 - r : r) * 9 + er % 9).find(q => !(A[q] && A[q].s === o) && attackers(A, q, s).length > attackers(B, q, s).length) : undefined;
    if (cas && cas !== castle(before, s)) ;
    else if (gq != null && A.some((q, i) => q && q.t === 'P' && q.s === o && i % 9 === er % 9 && rel(i, o) <= 5)) out.push(`${n(p)}で**${sqName(gq)}を守ります**。相手の飛車がねらっている場所なので、ここを受けておくと安心です。`);
    else if (p === 'P' && early && sees(B) && !sees(A)) out.push('**角の道を閉じて**、角の交換をさけます。じっくり陣形を作りたいときの手です。');
    else if (p === 'P' && bi >= 0 && B[bi] && targets(A, bi).length > targets(B, bi).length + 1) out.push('**角の通り道**を開けます。角が遠くまで利くようになり、攻めにも守りにも使えます。');
    else if (p === 'P' && A.some((q, i) => q && (q.t === 'R') && q.s === s && i % 9 === m.to % 9 && (m.to - i) * fwd > 0)) out.push(A[m.to + 9 * fwd] && A[m.to + 9 * fwd].s === o && A[m.to + 9 * fwd].t === 'P' ? '飛車の前の歩をぶつけます。交換になれば、飛車の道が開けて歩も手に入ります。' : rel(m.to, s) <= 4 ? '**飛車の前の歩**をさらにのばします。次に歩をぶつけて、交換や突破をねらう準備です。' : '**飛車の前の歩**を進めて、攻めの準備をします。');
    else if (p === 'P' && (m.to % 9 === 0 || m.to % 9 === 8)) out.push(rel(m.to, s) >= 5 ? '端の歩を突いて、玉の逃げ道を広げたり、端からの攻めにそなえたりします。' : '端から攻めるねらいです。');
    else if (p === 'P' && early && nat === 4 && rel(m.to, s) <= 5) out.push('**真ん中の歩**を進めて、中央に勢力を広げます。角や銀も使いやすくなります。');
    else if (p === 'P' && early && (nat === 2 || nat === 6) && rel(m.to, s) === 5 && A.some(q => q && q.t === 'N' && q.s === s)) out.push('歩を1つ進めて、**桂馬の通り道**を作ります。桂馬が前に出られるようになります。');
    else if (p === 'P' && early && (nat === 3 || nat === 5) && rel(m.to, s) === 5) out.push('歩を1つ進めて、うしろの金や銀が前に出る場所を作ります。');
    else if (p === 'R' && rel(m.from, s) < 7 && rel(m.to, s) >= 7) out.push('前に出ていた飛車を**安全な位置へ引きます**。大事な大駒を、取られる心配のない所へもどす手です。');
    else if (p === 'R' && early && (m.from / 9 | 0) === (m.to / 9 | 0) && rel(m.to, s) === 7 && Math.abs(m.to % 9 - m.from % 9) >= 2) out.push(m.from === (s ? 10 : 70) && (s ? k % 9 <= 4 : k % 9 >= 4) ? '飛車を横に動かして、**振り飛車**にします。玉は反対側に囲うのが基本です。' : '飛車を別の筋へ移して、攻める場所を変えます。相手の守りがうすい所をねらう動きです。');
    else if ((G.has(p) || p === 'S') && early && k >= 0 && k !== (s ? 4 : 76) && dist(m.to, k) <= 2 && dist(m.to, k) <= dist(m.from, k) && !cas) out.push(`${n(p)}を玉の近くに置いて、守りを固めます。金銀が集まるほど、攻められても崩れにくくなります。`);
    else if (p === 'K' && early && m.from !== (s ? 4 : 76) && rel(m.to, s) >= 7 && Math.abs(m.to % 9 - 4) > Math.abs(m.from % 9 - 4)) out.push('玉をさらに戦場から遠ざけます。奥に入るほど、攻められたときに安全です。');
    else if (p === 'K' && early) out.push(rel(m.to, s) >= 7 && ri >= 0 && Math.abs(file - ri % 9) > Math.abs(m.from % 9 - ri % 9) ? '玉を**飛車と反対側**へ動かします。飛車のいる所は戦場になりやすいので、離れた場所で囲いに入るのが基本です。' : rel(m.to, s) >= 7 && Math.abs(m.to % 9 - 4) > Math.abs(m.from % 9 - 4) ? '玉を戦場から遠ざけて、**囲い**に向かいます。戦いが始まる前に、玉を安全な場所へ移すのが基本です。' : '玉の位置をととのえます。');
    else if (p === 'S' && early && rel(m.to, s) < rel(m.from, s)) out.push(rel(m.to, s) === 7 ? '銀を1つ上げて、使いやすい場所に置きます。攻めにも守りにも動ける準備の手です。' : rel(m.to, s) === 6 ? '銀を歩のすぐうしろまで上げて、前に出る準備をします。守りにも攻めにも使える、いい位置です。' : '銀を前に出して、攻めに参加させます。飛車や角と力を合わせるのがねらいです。');
    else if (p === 'G' && early && rel(m.to, s) <= 6 && rel(m.to, s) < rel(m.from, s)) out.push('金を前に出して、盤の中央を厚くします。前に出た分、うしろのすき間には気をつけたい形です。');
    else if (p === 'G' && early && k >= 0 && rel(m.to, s) >= 6) out.push(file === (s ? 6 : 2) || file === (s ? 7 : 1) ? '金で左側（角の頭）を守ります。相手の飛車が攻めてくる場所なので、早めに固めておくと安心です。' : '金を動かして、陣形をととのえます。金は玉の近くで守りに使うのが基本です。');
    else if (p === 'B' && early && rel(m.to, s) >= 6) out.push('角の位置を変えて、守りに使ったり、別の方向をにらんだりします。');
    else if (p === 'N') out.push('桂馬を跳ねて、攻めに使います。後ろには戻れないので、タイミングが大事な手です。');
  }
  if (!safe && !check && (p !== 'P' || !out.length)) { const v = Math.min(exchange(A, m.to, o) - (VALUE[np] - VALUE[p]), np[0] === '+' ? VALUE[np.slice(1)] + 2 : 99); if (!got || VALUE[got.t] < v - 1) out.push(`**注意**：この${n(np)}は、取られる可能性があります。`); }
  if (out.every(t => t.startsWith('**注意**'))) { if (p === 'P') out.length = 0; out.unshift(quiet(before, m, after)); }
  return out.slice(0, 5);
}

// the same for a move with a known grade, so that a mistake is never praised without a word of doubt
export const told = (o, mine) => { const L = facts(o.before, o.m, o.after, o.prev, mine, o.ply); return o.k === 'bad' || o.k === 'awful' ? L.map(t => t.replace('取り返されないので、まるまる得です。', '取り返されません。でも、そのあいだに**ほかの所でもっと損**をします。')) : L; };

// ----- engine views, remembered per position -----
const memo = new Map();
export function view(st, nodes = 120000, multi = 2) {   // two callers asking about the same position share one search
  const k = toSfen(st) + multi; let p = memo.get(k); if (p) return p; if (memo.size > 400) memo.clear();
  p = E.look(st, nodes, multi).then(r => { if (!r) memo.delete(k); return multi > 1 ? longer(st, r) : r; }).catch(e => { memo.delete(k); throw e; }); memo.set(k, p); return p;
}
// A line that stops after a move or two explains little, so the engine reads on from its end.
export async function longer(st, r) {
  for (let i = 0; i < 2 && r && r.pv.length && r.pv.length < 6 && Math.abs(r.s) < 31000; i++) { let x = st; for (const u of r.pv) { const m = legalMoves(x).find(q => toUsi(q) === u); if (!m) return r; x = apply(x, m); } const e = await E.look(x, 40000, 1); if (!e || !e.pv.length) break; r.pv = r.pv.concat(e.pv); }
  return r;
}
export const wr = E.winRate;
export const GRADES = { best: ['◎', 'いちばんいい手'], good: ['○', 'いい手'], ok: ['△', '少しもったいない手'], bad: ['×', '悪い手'], awful: ['×', '大きなミス'] };
// a = view before (side to move), b = view after (other side), u = the move played
export function grade(a, b, u) {
  if (!a || !b) return null; if (a.king) return u && b && b.s === -32000 ? 'best' : 'awful'; if (b.king) return 'awful'; if (a.pv[0] === u) return 'best'; const d = wr(a.s) - wr(-b.s), cp = a.s + b.s;
  if (a.s < -31000) return 'good'; if (d < .025 || cp < 45) return 'good'; if (d < .08) return 'ok'; if (d < .2) return 'bad'; return 'awful';
}
// the same, but steps of well-known openings are never called mistakes just because the engine prefers something else
export function gradeAt(st, u, ply, a, b) {
  const k = grade(a, b, u); if ((k !== 'ok' && k !== 'bad') || ply >= 36 || !a || !b) return k; const loss = a.s + b.s;
  return loss < 330 && OPENINGS.some(o => progress(o, st, st.turn).some(x => x.u === u && !x.done && !x.off && (x.x.book || loss < 150))) ? 'good' : k;
}
export const standing = (s, you = 'あなた', foe = '相手') => s > 31000 ? `${you}に**詰み**がある局面` : s < -31000 ? `${foe}に**詰み**がある局面` : s > 1500 ? `${you}が勝勢` : s > 600 ? `${you}がはっきり有利` : s > 200 ? `${you}が少し有利` : s > -200 ? 'ほぼ互角' : s > -600 ? `${foe}が少し有利` : s > -1500 ? `${foe}がはっきり有利` : `${foe}が勝勢`;
const mat = (x, side) => x.board.reduce((n, q) => n + (q && q.t !== 'K' ? (q.s === side ? 1 : -1) * VALUE[q.t] : 0), 0) + [0, 1].reduce((n, s) => n + HAND_ORDER.reduce((k, t) => k + (x.hands[s][t] || 0) * VALUE[t], 0) * (s === side ? 1 : -1), 0);
// one sentence on what a doubtful move cost. before/after: positions around the move; a/b: their views; L: the line after it; q: the better line; me: true when the reader played it
export function cost({ before, a, b }, k, L, q, better, me) {
  if (!L || !q) return ''; const s = before.turn, m0 = mat(before, s), got = mat(L.end, s) - m0, could = mat(q.end, s) - m0;
  if (b.s > 31000) return me ? 'この手だと、相手に**詰まされて**しまいます。' : 'この手で、相手の玉に**詰み**ができました。';
  if (a.s > 31000) return me ? 'ここは、相手の玉を**詰ませるチャンス**でした。' : '相手は、あなたの玉を**詰ませるチャンス**をのがしました。';
  // a line can stop in the middle of an exchange, so the count only speaks when the evaluation agrees
  const big = a.s + b.s >= 220;
  if (big && got <= -2 && could >= got + 2) return me ? 'この手だと、**駒を損します**。' : 'この手のおかげで、あなたは**駒を得できます**。';
  if (big && could >= 3 && could >= got + 3) return me ? '損はしないけど、**駒を得するチャンス**をのがしています。' : '相手は、**駒を得するチャンス**をのがしました。';
  if (k === 'ok') return better ? `大きな損ではありません。でも、**${better}**のほうが役に立つ手でした。` : '大きな損ではありません。でも、もっと役に立つ手があります。';
  return '駒の数より、**玉の安全さや駒の働き**で差がつきます。進み方を見てみましょう。';
}
export const named = (st, u, prevTo) => { const m = u && legalMoves(st).find(x => toUsi(x) === u); return m ? { m, t: notation(st, m, prevTo) } : null; };
// the expected continuation as rows, with who gains what
export function lineOf(start, pv, prevTo, me, max = 8) {
  let x = start, prev = prevTo; const rows = [], got = [], lost = [];
  for (const u of pv.slice(0, 12)) { const n = named(x, u, prev); if (!n) break; const cap = x.board[n.m.to]; if (rows.length >= max && !cap) break; if (rows.length >= max + 3) break; const nx = apply(x, n.m), tag = [];
    if (cap) { tag.push(`${LONG[cap.t]}を取る`); (x.turn === me ? got : lost).push(LONG[cap.t]); } if (n.m.promote) tag.push('成る'); if (isMate(nx)) tag.push('詰み！'); else if (inCheck(nx, nx.turn)) tag.push('王手'); rows.push({ me: x.turn === me, t: n.t, tag: tag.join('・'), m: n.m, st: nx }); x = nx; prev = n.m.to; }
  const d = mat(x, me) - mat(start, me); let sum = ''; if (got.length || lost.length) sum = `取る駒：${got.join('・') || 'なし'}／取られる駒：${lost.join('・') || 'なし'}　→　` + (d >= 3 ? '**駒得**' : d === 2 ? 'すこし駒得' : d === -2 ? 'すこし駒損' : d <= -3 ? '**駒損**' : 'ほぼ同じ');
  return { rows, sum, end: x };
}
export const lineEl = (L, onpick) => L.rows.length ? h('div.lineb', h('ol.pv', L.rows.map((r, i) => h('li', h('button', { type: 'button', class: r.me ? 'me' : '', onclick: onpick ? () => onpick(L, i) : null, disabled: !onpick }, h('b', r.t), r.tag && h('small', r.tag))))), L.sum && rich(L.sum, 'p')) : null;
export const listEl = a => gloss(h('ul.fx', a.map(t => rich(t, 'li'))));
// is the other side's threatened move still good after the reader's reply?
const still = (x, u) => { const n = named(x, u); return n && !loose(apply(x, n.m).board, n.m.to); };

// In the opening many moves are equally good, so prefer one that builds a shape people really use.
// want: the opening chosen for the guide, or null = the one the player's moves so far resemble most.
async function shapeMove(st, v, want) {
  const me = st.turn, all = legalMoves(st), L = (want ? [opening(want)] : OPENINGS.filter(o => o.plan.length && o.id !== 'fune').map(o => { const c = progress(o, st, me).filter(x => !x.free); return [o, c.filter(x => x.done).length, c.length]; }).filter(x => x[1] >= 1 && x[1] < x[2]).sort((x, y) => y[1] - x[1]).slice(0, 2).map(x => x[0])).filter(Boolean);
  for (const o of L) { let n = 0; for (const x of progress(o, st, me).filter(q => !q.done && !q.off && !q.free)) { const m = all.find(q => toUsi(q) === x.u); if (!m) continue; if (n++ > 2) break; const w = await view(apply(st, m), 60000, 1); if (w && !w.king && v.s + w.s <= (want ? 190 : x.x.book ? 90 : 60)) return { o, x, m, u: x.u, w }; } }
  return null;
}
// everything worth saying about the recommended move in st (side to move = reader)
export async function advise(st, prevTo, ply, want = null) {
  let v = await view(st); if (!v || !v.pv.length) return null; let best = named(st, v.pv[0], prevTo), shape = null; if (!best) return null; const me = st.turn;
  if (ply < 34 && Math.abs(v.s) < 450 && !inCheck(st, me) && !st.board[best.m.to] && !best.m.promote) { shape = await shapeMove(st, v, want); if (shape && shape.u !== v.pv[0]) { best = named(st, shape.u, prevTo); v = { ...v, s: -shape.w.s, pv: [shape.u, ...shape.w.pv], alt: [{ s: v.s, pv: v.pv }] }; } else if (shape) shape.same = true; }
  const mid = apply(st, best.m), why = facts(st, best.m, mid, prevTo, true, ply); let threat = null; if (shape) why.unshift(`**${shape.o.name}**の形に近づく手です（${shape.x.why}）。`);
  if (!inCheck(st, me)) { const pass = { ...st, turn: 1 - me }, i = await view(pass, 60000, 1), n = i && !i.king && i.pv.length && named(pass, i.pv[0]); if (n && !kingCapture(pass) && (n.m.promote || (!n.m.drop && pass.board[n.m.to]) || i.s > 31000)) threat = { ...n, u: i.pv[0], mate: i.s > 31000, st: pass }; }
  if (threat && best.m.to !== threat.m.from) { if (threat.mate || !still(mid, threat.u)) why.push(`相手のねらい（${threat.t}）を防ぐ意味もあります。`); else why.push(`相手のねらい（${threat.t}）は残りますが、この手のほうが大きいという判断です。`); }
  if (!inCheck(mid, mid.turn) && v.s < 31000) { const again = { ...mid, turn: me }, i = await view(again, 60000, 1), n = i && !i.king && i.pv.length && named(again, i.pv[0]); if (n && (i.s > 31000 || !shape)) { const c = again.board[n.m.to], w = i.s > 31000 ? `次に${n.t}から**詰ます**ねらいがあります。` : c ? (why.some(t => t.includes(`（${sqName(n.m.to)}）を取るねらい`)) ? '' : `次に${n.t}で${LONG[c.t]}を取るねらいがあります。`) : n.m.promote ? `次に${n.t}と、敵陣で成るねらいがあります。` : inCheck(apply(again, n.m), 1 - me) ? `次に${n.t}と王手をかけるねらいがあります。` : `このあとは${n.t}と続けるのが、自然な流れです。`; if (w) why.push(w); } }
  const a = v.alt && v.alt[0], alt = a && named(st, a.pv[0], prevTo); if (alt && v.s < 31000) { const g = v.s - a.s; if (alt.m && !(alt.m.to === best.m.to && alt.m.from === best.m.from && alt.m.drop === best.m.drop)) why.push(g > 300 ? `**ほぼこの一手**です。次に良い${alt.t}でも、かなり損をします。` : g > 90 ? `次に良いのは${alt.t}ですが、この手のほうが上です。` : `${alt.t}も同じくらい良い手です。`); }
  return { best, why, threat, v, line: lineOf(st, v.pv, prevTo, me) };
}

// the four questions to ask before every move, answered for this position
export async function survey(st, ply) {
  const me = st.turn, chk = inCheck(st, me), all = legalMoves(st), v = await view(st); let threat = null, chance = null;
  if (!chk) { const pass = { ...st, turn: 1 - me }, i = kingCapture(pass) ? null : await view(pass, 60000, 1), n = i && !i.king && i.pv.length && named(pass, i.pv[0]); if (n) { const c = pass.board[n.m.to]; threat = { m: n.m, t: n.t, mate: i.s > 31000, cap: c ? c.t : null, pro: !!n.m.promote, hit: !!c && !loose(apply(pass, n.m).board, n.m.to), sharp: !!v && i.s > -60 && i.s + (v.alt && v.alt[0] ? Math.min(v.s, v.alt[0].s + 40) : v.s) > 260, why: facts(pass, n.m, apply(pass, n.m), null, false, ply)[0] }; } }
  // a strong attacking move for the side to move: what kind is it? (the move itself is not named)
  const b = v && !v.king && v.pv.length ? named(st, v.pv[0]) : null; if (b) { const nx = apply(st, b.m), gap = v.alt && v.alt[0] ? v.s - v.alt[0].s : 0, c = st.board[b.m.to], fork = facts(st, b.m, nx, null, true, ply).some(t => t.includes('両取り')); chance = v.s > 31000 ? 'king' : fork ? 'fork' : v.s > -400 && gap > 200 ? (inCheck(nx, 1 - me) ? 'check' : b.m.promote ? 'pro' : c ? 'cap' : 'some') : null; }
  const free = [...new Set(all.filter(m => !m.drop && st.board[m.to]).map(m => m.to))].map(i => ({ i, t: st.board[i].t, v: exchange(st.board, i, me), free: !attackers(st.board, i, 1 - me).length })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
  const hot = st.board.flatMap((p, i) => p && p.s === me && p.t !== 'K' && loose(st.board, i) ? [{ i, t: p.t, v: exchange(st.board, i, 1 - me) }] : []).sort((a, b) => b.v - a.v).slice(0, 3); return { chk, threat, free, hot, chance };
}
