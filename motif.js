// Gives well-known shapes their names when they turn up in a real game: castles, tricks and mating blows. The ids are those of the encyclopedia (zukan.js).
import { VALUE, LONG, targets, attackers, loose, inCheck, kingAt, checkers, isMate, rel, apply, fromUsi } from './rules.js';

// castles seen from side 0, the special ones first
const SHAPE = [
  ['kan', '銀冠', 'K2h S2g G3h', '玉の頭がとても固く、上から攻められにくい形です。'], ['taka', '高美濃囲い', 'K2h S3h G4g G4i', '横だけでなく、上からの攻めにも強くなりました。'], ['mino', '美濃囲い', 'K2h S3h G4i G5h', '金銀3枚がつながって、横からの攻めに強い形です。'],
  ['kata', '片美濃囲い', 'K2h S3h G4i', '少ない手数で、玉がしっかり守られます。左の金も寄せると、美濃囲いになります。'],
  ['furiana', '振り飛車穴熊', 'K1i L1h S2h', '玉がいちばん端にもぐって、王手がかかりにくくなりました。'], ['ibiana', '居飛車穴熊', 'K9i L9h S8h', '玉がいちばん端にもぐって、王手がかかりにくくなりました。'], ['hidari', '左美濃', 'K8h S7h G6i G5h', '居飛車のまま、美濃囲いの固さが手に入りました。'],
  ['yagura', '矢倉囲い', 'K8h G7h G6g S7g', '上からの攻めを、がっちり受け止める形です。'], ['gan', '雁木囲い', 'K6i G7h S6g S4g', '2枚の銀が並んで、攻めにも守りにも使える形です。'], ['kani', 'カニ囲い', 'K6i G7h G5h S6h', 'ここから矢倉へ進むことも、早めに攻めることもできます。'],
  ['funa', '舟囲い', 'K7h G6i G5h', '早く組めて、すぐに攻めへ移れる形です。'], ['naka', '中住まい', 'K5h G7h G3h', '左右の金で、飛車や角を打ちこまれるスキをなくす形です。']].map(([id, n, s, t]) => [id, n, s.split(' ').map(w => [w[0], 'abcdefghi'.indexOf(w[2]) * 9 + 9 - +w[1]]), t]);
export const castleOf = (st, s) => SHAPE.find(([, , l]) => l.every(([t, i]) => { const p = st.board[s ? 80 - i : i]; return p && p.s === s && p.t === t; })) || null;

const BIG = new Set(['G', 'R', 'B', '+R', '+B']), HEAD = new Set(['S', 'G', 'R', 'B', 'L', '+R', '+B', '+S', '+N', '+L', '+P']);
// the trick a move is known as: { id, name, t } or null. foe = whose pieces are hit, in the reader's words
export function trick(before, m, after, prevTo, foe = '相手の') {
  const s = before.turn, o = 1 - s, A = after.board, f = s ? 1 : -1, r = rel(m.to, s), c = m.to % 9, p = A[m.to].t, front = r > 0 ? A[m.to + 9 * f] : null, hit = front && front.s === o ? front.t : '', safe = !loose(A, m.to), n = t => LONG[t], out = (id, name, t) => ({ id, name, t });
  if (p === 'P') {
    if (m.drop && r === 8) return front && front.s === s && front.t === 'G' ? out('soko', '底歩', '金の下に歩を打つ**底歩**です。飛車や龍の、横からの攻めをがっちり止めます。') : null;
    if (hit === 'N' && safe && r >= 3) return out('keitou', '桂頭の歩', `${foe}桂馬の頭をねらう**桂頭の歩**です。桂馬は目の前のマスに進めないので、次に取るねらいがあります。`);
    if (!m.drop) return null;
    if (hit === 'P' && m.to + 9 * f === prevTo && r <= 4 && before.got === 'P') return out('tsugi', '継ぎ歩', '同じ筋に続けて歩を使う、**継ぎ歩**です。相手の歩を引っぱり出して、次の攻めにつなげます。');
    if (hit === 'P' && r >= 2 && r <= 4 && attackers(A, m.to, s).length) return out('awase', '合わせの歩', '相手の歩の前に打つ**合わせの歩**です。取られても取り返せるので、うしろの駒が前に出られます。');
    if (HEAD.has(hit) && r <= 4) return out('tataki', 'たたきの歩', `${foe}${n(hit)}の頭に打つ**たたきの歩**です。取るか逃げるかをせまって、形をくずします。`);
    if (!front && r >= 1 && r <= 3 && safe) return out('tare', '垂れ歩', '次に成って「と金」を作るねらいの、**垂れ歩**です。放っておくと、大きな攻めになります。');
    return null;
  }
  const T = targets(A, m.to), ek = kingAt(after, o), take = i => A[i] && A[i].s === o && loose(A, i);
  if (safe && ek >= 0 && T.includes(ek) && T.some(i => A[i] && 'R'.includes(A[i].t.replace('+', '')) && take(i))) return out('oute', '王手飛車', `**王手飛車**です！ 玉を逃げると、${foe}${n(A[T.find(i => A[i] && A[i].t.replace('+', '') === 'R')].t)}が取れます。`);
  if (p === 'S' && m.drop && safe) { const b = [-1, 1].map(d => c + d >= 0 && c + d < 9 && r < 8 ? A[m.to - 9 * f + d] : null); if (b.every(q => q && q.s === o && BIG.has(q.t))) return out('wari', '割り打ちの銀', `**割り打ちの銀**です。金や飛車の弱点「ななめうしろ」から、${foe}駒を2つ同時にねらいます。`); }
  if (p === 'N' && safe && T.length === 2 && T.every(i => A[i] && VALUE[A[i].t] >= 5)) return out('fundoshi', 'ふんどしの桂', `**ふんどしの桂**です。桂馬1枚で、${foe}${n(A[T[0]].t)}と${n(A[T[1]].t)}を同時にねらいます。`);
  if (p === 'L' && m.drop && safe) { let i = m.to + 9 * f, L = []; for (; i >= 0 && i < 81 && L.length < 2; i += 9 * f) if (A[i]) { if (A[i].s === s) break; L.push(i); } if (L.length === 2 && VALUE[A[L[0]].t] >= 4 && VALUE[A[L[1]].t] >= 5 && L[0] !== m.to + 9 * f) return out('dengaku', '田楽刺し', `**田楽刺し**です。たてに並んだ${foe}${n(A[L[0]].t)}と${n(A[L[1]].t)}を、香車でくし刺しにします。`); }
  if (p.replace('+', '') === 'R' && safe) { const h = T.filter(i => A[i] && A[i].t !== 'K' && VALUE[A[i].t] >= 3 && take(i)), v = h.filter(i => i % 9 === c), w = h.filter(i => (i / 9 | 0) === (m.to / 9 | 0)); if (v.length && w.length) return out('juji', '十字飛車', `**十字飛車**です。飛車のたてと横の利きで、${foe}${n(A[v[0]].t)}と${n(A[w[0]].t)}を同時にねらいます。`); }
  return null;
}
// the name of the final blow, or null
const GOLD = ['G', '+P', '+L', '+N', '+S'];
export function blow(before, m, after) {
  if (!isMate(after)) return null; const s = before.turn, o = 1 - s, k = kingAt(after, o), t = after.board[m.to].t, C = checkers(after, o), dr = ((m.to / 9 | 0) - (k / 9 | 0)) * (s ? -1 : 1), df = Math.abs(m.to % 9 - k % 9);
  if (C.length > 1) return 'open'; if (!C.includes(m.to)) return null;
  const near = attackers(after.board, m.to, s);   // the dragon, one square away from the king on the same line, holds the piece that strikes
  if (t !== '+R' && after.board.some((p, i) => p && p.s === s && p.t === '+R' && near.includes(i) && ((Math.abs(i % 9 - k % 9) === 2 && (i / 9 | 0) === (k / 9 | 0)) || (i % 9 === k % 9 && Math.abs((i / 9 | 0) - (k / 9 | 0)) === 2)))) return 'ikken';
  if (GOLD.includes(t)) return !dr ? 'side' : df ? 'shoulder' : dr > 0 ? 'head' : 'tail'; return { N: 'knight', S: 'silver', P: 'spear', L: 'spear', R: 'rook', '+R': 'rook', B: 'bishop', '+B': 'bishop' }[t] || null;
}
// everything one side managed in a game: [{ id, k, sure }], k = move number from 0. Tricks still need a look by the engine (sure = false).
export function harvest(start, moves, me) {
  const out = [], seen = new Set(), S = [start], add = (id, k, sure) => { if (id && !(sure && seen.has(id))) { seen.add(id); out.push({ id, k, sure }); } }; let prev = null;
  moves.forEach((x, k) => { const m = typeof x === 'string' ? fromUsi(x) : x, b = S[k], a = apply(b, m); S.push(a); if (b.turn === me && kingAt(a, 1 - me) >= 0) { const c = castleOf(a, me), c0 = castleOf(b, me); if (c && (!c0 || c0[0] !== c[0])) add(c[0], k, true); const t = trick(b, m, a, prev); if (t) add(t.id, k, false); } prev = m.to; });
  const n = moves.length; if (n > 2 && kingAt(S[n], 1 - me) < 0) { const k = n - 3, b = S[k], m = typeof moves[k] === 'string' ? fromUsi(moves[k]) : moves[k]; if (b.turn === me) { add(blow(b, m, S[k + 1]), k, true); const at = i => { const q = moves[i]; return (typeof q === 'string' ? fromUsi(q) : q).to; }; if (isMate(S[k + 1]) && k >= 2 && at(k - 1) === at(k - 2) && inCheck(S[k - 1], 1 - me)) add('sac', k - 2, true); } }
  return { list: out, states: S };
}
