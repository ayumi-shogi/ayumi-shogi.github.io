// Shogi rules. Board index = row*9+col, row 0 = 一段, col 0 = 9筋. Side 0 = 先手 (moves up), 1 = 後手.
export const HAND_ORDER = ['R', 'B', 'G', 'S', 'N', 'L', 'P'];
export const NAME = { P: '歩', L: '香', N: '桂', S: '銀', G: '金', B: '角', R: '飛', K: '玉', '+P': 'と', '+L': '成香', '+N': '成桂', '+S': '成銀', '+B': '馬', '+R': '龍' };
export const LONG = { P: '歩', L: '香車', N: '桂馬', S: '銀', G: '金', B: '角', R: '飛車', K: '玉', '+P': 'と金', '+L': '成香', '+N': '成桂', '+S': '成銀', '+B': '馬', '+R': '龍' };
const GOLD = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [0, 1]], KING = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]], ORTH = [[0, -1], [-1, 0], [1, 0], [0, 1]];
export const STEPS = { P: [[0, -1]], L: [], N: [[-1, -2], [1, -2]], S: [[-1, -1], [0, -1], [1, -1], [-1, 1], [1, 1]], G: GOLD, K: KING, B: [], R: [], '+P': GOLD, '+L': GOLD, '+N': GOLD, '+S': GOLD, '+B': ORTH, '+R': DIAG };
export const SLIDES = { L: [[0, -1]], B: DIAG, R: ORTH, '+B': DIAG, '+R': ORTH };
export const PROMOTABLE = new Set(['P', 'L', 'N', 'S', 'B', 'R']);
export const VALUE = { P: 1, L: 3, N: 4, S: 5, G: 6, B: 8, R: 10, K: 100, '+P': 7, '+L': 6, '+N': 6, '+S': 6, '+B': 11, '+R': 13 };
export const START = 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b - 1';
export const HANDICAPS = [
  { id: 'none', name: 'なし（平手）', sfen: START },
  { id: 'L', name: '香落ち', sfen: 'lnsgkgsn1/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' },
  { id: 'B', name: '角落ち', sfen: 'lnsgkgsnl/1r7/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' },
  { id: 'R', name: '飛車落ち', sfen: 'lnsgkgsnl/7b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' },
  { id: '2', name: '二枚落ち', sfen: 'lnsgkgsnl/9/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' },
  { id: '4', name: '四枚落ち', sfen: '1nsgkgsn1/9/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' },
  { id: '6', name: '六枚落ち', sfen: '2sgkgs2/9/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' },
  { id: '8', name: '八枚落ち', sfen: '3gkg3/9/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' },
  { id: '10', name: '十枚落ち', sfen: '4k4/9/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL w - 1' }];

export const sq = i => `${9 - i % 9}${'abcdefghi'[i / 9 | 0]}`;
export const idx = s => ('abcdefghi'.indexOf(s[1])) * 9 + 9 - +s[0];
export const ZEN = '９８７６５４３２１', KAN = '一二三四五六七八九';
export const sqName = i => ZEN[i % 9] + KAN[i / 9 | 0];

export function fromSfen(sfen) {
  const [rows, turn, hand] = sfen.split(' '), board = [], hands = [{}, {}];
  for (const row of rows.split('/')) { let plus = '';
    for (const ch of row) { if (ch === '+') plus = '+'; else if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) board.push(null);
      else { board.push({ t: plus + ch.toUpperCase(), s: ch === ch.toUpperCase() ? 0 : 1 }); plus = ''; } } }
  if (hand && hand !== '-') for (const [, n, ch] of hand.matchAll(/(\d*)([a-zA-Z])/g)) hands[ch === ch.toUpperCase() ? 0 : 1][ch.toUpperCase()] = +n || 1;
  return { board, hands, turn: turn === 'w' ? 1 : 0 };
}
export function toSfen(st) {
  const rows = [];
  for (let r = 0; r < 9; r++) { let row = '', gap = 0;
    for (let c = 0; c < 9; c++) { const p = st.board[r * 9 + c]; if (!p) { gap++; continue; } if (gap) row += gap; gap = 0; row += p.s ? p.t.toLowerCase() : p.t; }
    rows.push(row + (gap || '')); }
  const hand = [0, 1].flatMap(s => HAND_ORDER.filter(t => st.hands[s][t]).map(t => (st.hands[s][t] > 1 ? st.hands[s][t] : '') + (s ? t.toLowerCase() : t))).join('');
  return `${rows.join('/')} ${st.turn ? 'w' : 'b'} ${hand || '-'} 1`;
}
// short form used by the lessons: 'K5i G4h k5a +p3c' and hands as 'G2P'
export function setup(pieces, hand = '', foe = '', turn = 0) {
  const board = Array(81).fill(null), hands = [{}, {}];
  for (const w of pieces.trim().split(/\s+/)) { if (!w) continue; const m = w.match(/^(\+?)([a-zA-Z])(\d[a-i])$/); board[idx(m[3])] = { t: m[1] + m[2].toUpperCase(), s: m[2] === m[2].toUpperCase() ? 0 : 1 }; }
  [hand, foe].forEach((h, s) => { for (const [, n, ch] of h.matchAll(/(\d*)([A-Z])/g)) hands[s][ch] = (hands[s][ch] || 0) + (+n || 1); });
  return { board, hands, turn };
}
export function targets(board, i) {
  const { t, s } = board[i], f = s === 0 ? 1 : -1, r = i / 9 | 0, c = i % 9, out = [];
  const add = (x, y) => { if (x < 0 || x > 8 || y < 0 || y > 8) return false; const q = board[y * 9 + x]; if (q && q.s === s) return false; out.push(y * 9 + x); return !q; };
  for (const [dx, dy] of STEPS[t]) add(c + dx * f, r + dy * f);
  for (const [dx, dy] of SLIDES[t] || []) for (let k = 1; add(c + dx * f * k, r + dy * f * k); k++);
  return out;
}
export const kingAt = (st, side) => st.board.findIndex(p => p && p.t === 'K' && p.s === side);
export function inCheck(st, side) { const k = kingAt(st, side); return k >= 0 && st.board.some((p, i) => p && p.s !== side && targets(st.board, i).includes(k)); }
export function checkers(st, side) { const k = kingAt(st, side), o = []; if (k >= 0) st.board.forEach((p, i) => { if (p && p.s !== side && targets(st.board, i).includes(k)) o.push(i); }); return o; }
export function apply(st, m) {
  const board = st.board.slice(), hands = [{ ...st.hands[0] }, { ...st.hands[1] }], s = st.turn;
  if (m.drop) { board[m.to] = { t: m.drop, s }; hands[s][m.drop]--; }
  else { const p = board[m.from], q = board[m.to]; if (q) { const b = q.t.replace('+', ''); if (b !== 'K') hands[s][b] = (hands[s][b] || 0) + 1; }
    board[m.to] = { t: m.promote ? '+' + p.t : p.t, s }; board[m.from] = null; }
  return { board, hands, turn: 1 - s, got: m.drop || !st.board[m.to] ? '' : st.board[m.to].t };
}
export const rel = (i, s) => s === 0 ? i / 9 | 0 : 8 - (i / 9 | 0);   // 0 = farthest rank for side s
export const stuck = (t, i, s) => ((t === 'P' || t === 'L') && rel(i, s) === 0) || (t === 'N' && rel(i, s) <= 1);
export const canPromote = (t, from, to, s) => PROMOTABLE.has(t) && (rel(from, s) <= 2 || rel(to, s) <= 2);
export const nifu = (st, to, s) => st.board.some((p, i) => p && p.s === s && p.t === 'P' && i % 9 === to % 9);
// loose: moves that leave your own king capturable are allowed too. noDropMate: skip the pawn-drop-mate test.
export function legalMoves(st, noDropMate, loose, only) {
  const s = st.turn, out = [];
  const push = m => { const n = apply(st, m); if (loose || !inCheck(n, s)) { if (m.drop === 'P' && !noDropMate && inCheck(n, 1 - s) && !legalMoves(n, true).length) return; out.push(m); } };
  st.board.forEach((p, from) => { if (!p || p.s !== s || (only && only.from !== from)) return;
    for (const to of targets(st.board, from)) { if (canPromote(p.t, from, to, s)) push({ from, to, promote: true }); if (!stuck(p.t, to, s)) push({ from, to, promote: false }); } });
  for (const t of HAND_ORDER) { if (!st.hands[s][t] || (only && only.drop !== t)) continue;
    for (let to = 0; to < 81; to++) { if (st.board[to] || stuck(t, to, s) || (t === 'P' && nifu(st, to, s))) continue; push({ drop: t, to }); } }
  return out;
}
export const isMate = st => inCheck(st, st.turn) && !legalMoves(st).length;
export const kingCapture = st => { const k = kingAt(st, 1 - st.turn); if (k < 0) return null; for (let i = 0; i < 81; i++) { const p = st.board[i]; if (p && p.s === st.turn && targets(st.board, i).includes(k)) return { from: i, to: k, promote: canPromote(p.t, i, k, p.s) }; } return null; };
export const toUsi = m => m.drop ? `${m.drop}*${sq(m.to)}` : sq(m.from) + sq(m.to) + (m.promote ? '+' : '');
export const fromUsi = u => u[1] === '*' ? { drop: u[0], to: idx(u.slice(2)) } : { from: idx(u), to: idx(u.slice(2)), promote: u[4] === '+' };
export const same = (a, b) => a && b && a.to === b.to && a.from === b.from && a.drop === b.drop && !!a.promote === !!b.promote;
export const stateKey = st => st.turn + st.board.map(p => p ? p.s + p.t : '.').join(',') + JSON.stringify(st.hands.map(h => HAND_ORDER.map(t => h[t] || 0)));

// ----- notation -----
function relative(st, m, t, s) {   // 右・左・上・引・寄・直
  const others = []; st.board.forEach((p, i) => { if (p && p.s === s && p.t === t && i !== m.from && targets(st.board, i).includes(m.to)) others.push(i); });
  if (m.drop) return others.length ? '打' : ''; if (!others.length) return '';
  const f = s === 0 ? 1 : -1, dy = i => Math.sign((m.to / 9 | 0) - (i / 9 | 0)) * f, x = i => (i % 9 - m.to % 9) * f, all = [m.from, ...others];
  const mv = dy(m.from), word = mv < 0 ? '上' : mv > 0 ? '引' : '寄';
  if (['G', 'S', '+P', '+L', '+N', '+S'].includes(t) && x(m.from) === 0 && mv < 0) return '直';
  if (all.filter(i => dy(i) === mv).length === 1) return word;
  const xs = all.map(x), side = x(m.from) === Math.max(...xs) ? '右' : x(m.from) === Math.min(...xs) ? '左' : '';
  if (side && xs.filter(v => v === x(m.from)).length === 1) return side; return side + word;
}
export function notation(st, m, prevTo, mark = true) {
  const s = st.turn, t = m.drop || st.board[m.from].t, to = m.to === prevTo ? '同' : sqName(m.to);
  const can = !m.drop && canPromote(t, m.from, m.to, s);
  return (mark ? (s ? '△' : '▲') : '') + to + NAME[t] + relative(st, m, t, s) + (m.promote ? '成' : can ? '不成' : '');
}
const KN = ['いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'], PN = { P: 'ふ', L: 'きょう', N: 'けい', S: 'ぎん', G: 'きん', B: 'かく', R: 'ひしゃ', K: 'ぎょく', '+P': 'と', '+L': 'なりきょう', '+N': 'なりけい', '+S': 'なりぎん', '+B': 'うま', '+R': 'りゅう' };
export const yomi = (i, t) => KN[8 - i % 9] + KN[i / 9 | 0] + (t ? PN[t] : '');

// ----- who attacks what -----
export const attackers = (board, i, side) => { const b = board.slice(); b[i] = { t: 'P', s: 1 - side }; return b.map((p, j) => p && p.s === side && j !== i && targets(b, j).includes(i) ? j : -1).filter(j => j >= 0); };
// value won by `side` starting captures on square i (static exchange)
export function exchange(board, i, side) {
  const on = board[i]; if (!on) return 0; const a = attackers(board, i, side); if (!a.length) return 0;
  a.sort((x, y) => VALUE[board[x].t] - VALUE[board[y].t]); const from = a[0], b = board.slice(); if (board[from].t === 'K' && attackers(board, i, 1 - side).length) return 0;
  b[i] = board[from]; b[from] = null; return Math.max(0, VALUE[on.t] - exchange(b, i, 1 - side));
}
export const loose = (board, i) => board[i].t !== 'K' && exchange(board, i, 1 - board[i].s) > 0;   // can be taken at a profit
