// Mate checking used by lessons and puzzles (no engine needed).
import { legalMoves, apply, inCheck, isMate, kingAt, targets } from './rules.js';
export const checksOf = st => legalMoves(st).filter(m => inCheck(apply(st, m), 1 - st.turn));
const quick = st => { const k = kingAt(st, 1 - st.turn), near = m => Math.abs(m.to % 9 - k % 9) <= 2 && Math.abs((m.to / 9 | 0) - (k / 9 | 0)) <= 2; return checksOf(st).sort((a, b) => near(b) - near(a)); };
export const mates1 = st => quick(st).filter(m => isMate(apply(st, m)));
const hasMate1 = st => quick(st).some(m => isMate(apply(st, m)));
// can the side to move force mate within n plies (n odd)?
export function matesIn(st, n) { if (n <= 1) return hasMate1(st); return quick(st).some(m => forces(st, m, n)); }
// does move m lead to a forced mate within n plies (m included)?
export function forces(st, m, n) { const a = apply(st, m); if (!inCheck(a, a.turn)) return false; const r = legalMoves(a); if (!r.length) return true; if (n < 3) return false; return r.every(x => matesIn(apply(a, x), n - 2)); }
// the defence that holds out longest (or refutes)
export function bestReply(st, left) { const r = legalMoves(st); if (!r.length) return null; let esc = r.filter(x => !matesIn(apply(st, x), left)); if (esc.length) { const cap = esc.filter(x => st.board[x.to]); return (cap.length ? cap : esc)[0]; }
  if (left > 1) { const slow = r.filter(x => !hasMate1(apply(st, x))); if (slow.length) return slow[Math.random() * slow.length | 0]; } const nd = r.filter(x => !x.drop); return (nd.length ? nd : r)[Math.random() * (nd.length || r.length) | 0]; }
