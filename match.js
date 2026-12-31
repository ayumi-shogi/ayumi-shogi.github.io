// One game between two people over the network: everything both phones and the server have to agree on.
// No screen and no connection in here, because server/worker.js uses this file too. The rules are those of the whole app: a king may be left in check, and is then taken.
import { HANDICAPS, fromSfen, apply, legalMoves, inCheck, kingAt, kingCapture, stateKey, toUsi, fromUsi } from './rules.js';
export const V = 1;   // the version of the messages between app and server
export const CLOCKS = ['', '30s', '300', '600', '1200'];   // none, seconds for every move, or seconds for the whole game
export const baseOf = hc => (HANDICAPS.find(x => x.id === (hc || 'none')) || HANDICAPS[0]).sfen;
export const firstOf = hc => fromSfen(baseOf(hc)).turn;   // with a handicap the side with fewer pieces begins
export class Match {
  constructor(hc, list = []) { this.st = fromSfen(baseOf(hc)); this.first = this.st.turn; this.list = []; this.keys = [stateKey(this.st)]; this.chk = [false]; for (const u of list) if (!this.add(u)) break; }
  // the move, if it is allowed now
  find(u) {
    if (typeof u !== 'string' || !/^([RBGSNLP]\*[1-9][a-i]|[1-9][a-i][1-9][a-i]\+?)$/.test(u)) return null; const m = fromUsi(u), s = this.st.turn, p = m.drop ? null : this.st.board[m.from];
    if (m.drop ? !this.st.hands[s][m.drop] : !p || p.s !== s) return null; return legalMoves(this.st, false, true, m.drop ? { drop: m.drop } : { from: m.from }).find(x => toUsi(x) === u) || null;
  }
  add(u) { const m = this.find(u); if (!m) return null; this.st = apply(this.st, m); this.list.push(u); this.keys.push(stateKey(this.st)); this.chk.push(inCheck(this.st, this.st.turn)); return m; }
  // how the game ended: w = the side that won (-1: nobody), k = king, perp (four times the same position by checking all the time), rep, max
  over() {
    const st = this.st, n = this.list.length; if (kingAt(st, st.turn) < 0) return { w: 1 - st.turn, k: 'king' }; if (kingCapture(st)) return null; const k = this.keys[n], at = []; this.keys.forEach((x, i) => { if (x === k) at.push(i); });
    if (at.length >= 4) { for (const s of [0, 1]) { let all = true; for (let i = at[0] + 1; i <= n; i++) if ((i - 1 + this.first) % 2 === s && !this.chk[i]) all = false; if (all) return { w: 1 - s, k: 'perp' }; } return { w: -1, k: 'rep' }; }
    return n >= 500 ? { w: -1, k: 'max' } : null;
  }
}
