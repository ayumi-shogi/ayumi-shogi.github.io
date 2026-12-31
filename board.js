// The board: drawing, sliding pieces, tapping and dragging. Used by games, lessons, puzzles and reviews.
import { h } from './ui.js';
import { GLYPH, GLYPH2 } from './glyphs.js';
import { S } from './store.js';
import { STEPS, SLIDES, NAME, LONG, HAND_ORDER, legalMoves, inCheck, kingAt, sqName, ZEN, KAN, loose, exchange, apply, VALUE } from './rules.js';

// ----- the one sound of the app: a piece meeting the board (the music, which is off at first, is in music.js) -----
let ac;
export const audio = () => ac;
export function unlock() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.onstatechange = () => dispatchEvent(new Event('ippo-audio')); } if (ac.state !== 'running' && !document.hidden) ac.resume(); } catch {} }
export function clack() {
  if (!ac || !S.set.sound || document.hidden) return; const t = ac.currentTime, n = ac.sampleRate * .09 | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .006));
  for (const [f, q, g] of [[1100, 9, 2.5], [2600, 6, 1.7], [420, 7, 1.5]]) { const s = ac.createBufferSource(), k = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = b; k.type = 'bandpass'; k.frequency.value = f * (.97 + Math.random() * .06); k.Q.value = q; v.gain.value = g; s.connect(k).connect(v).connect(ac.destination); s.start(t); }
}
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, unlock, true);   // iPhones only accept some of these as a real touch

// ----- pieces -----
const SIZE = { K: 1, R: .97, B: .97, G: .94, S: .94, N: .9, L: .88, P: .84 };
const SPOT = { '-1,-1': [23, 34], '0,-1': [50, 15], '1,-1': [77, 34], '-1,0': [14, 64], '1,0': [86, 64], '-1,1': [14, 94], '0,1': [50, 97], '1,1': [86, 94], '-1,-2': [35, 20], '1,-2': [65, 20] };
export function defs() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', 0); s.setAttribute('height', 0); s.setAttribute('aria-hidden', 'true'); s.style.position = 'absolute';
  s.innerHTML = `<defs><linearGradient id="kg" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="var(--koma)"/><stop offset="1" stop-color="var(--koma2)"/></linearGradient>
  <symbol id="kb" viewBox="0 0 100 110"><path d="M49 6.5 82.5 21q2 1 2.4 3.200L97 103q.4 4-3.6 4H8.600Q4.6 107 5 103L17.1 24.200Q17.5 22 19.5 21L49 6.500q1-.5 2 0z" fill="#3a2508" opacity=".34"/><path d="M48.8 2.500q1.2-.6 2.4 0L83 16.800q2 1 2.4 3.200L96 98.500q.4 3.5-3.2 3.500H7.200Q3.6 102 4 98.500L14.6 20q.4-2.2 2.4-3.200z" fill="url(#kg)"/><path d="M4 98.500q-.4 3.5 3.2 3.500h85.600q3.6 0 3.2-3.500l-.6-4.200q-.2 2.7-3 2.700H7.600q-2.8 0-3-2.700z" fill="#a9772f" opacity=".55"/><path d="M50 4.5 17 19.3 14.6 20l2.4-3.200L48.8 2.500q1.2-.6 2.4 0L83 16.800l2.4 3.2-2.4-.7z" fill="#fff" opacity=".5"/><path d="M34 14 27 101M58 7l5 94M74 15l9 86" stroke="#b98a3e" stroke-width=".7" opacity=".28" fill="none"/></symbol>
  ${Object.entries(GLYPH).map(([k, d]) => `<symbol id="g${k.replace('+', 'p')}" viewBox="0 0 100 110"><path d="${d}"/></symbol>`).join('')}${Object.entries(GLYPH2).map(([k, d]) => `<symbol id="h${k.replace('+', 'p')}" viewBox="0 0 100 110"><path d="${d}"/></symbol>`).join('')}</defs>`.replace(/(\.\d)00\b/g, '$1');
  document.body.prepend(s);
}
const GX = 'width="100" height="110"';
function face(t, side, style) {   // the inside of a piece picture, 100 x 110
  const g = t === 'K' && side ? 'OU' : t.replace('+', 'p'); let guide = '';
  if (style === 'guide') {
    for (const [x, y] of STEPS[t]) { const p = SPOT[x + ',' + y]; guide += `<circle cx="${p[0]}" cy="${p[1]}" r="5" fill="#2c4494"/>`; }
    for (const [x, y] of SLIDES[t] || []) { const p = SPOT[x + ',' + y], a = Math.atan2(y, x) * 180 / Math.PI; guide += `<path d="M-8-7.5 8 0-8 7.500z" transform="translate(${p}) rotate(${a})" fill="#d5372a"/>`; }
  }
  return `<use href="#kb" ${GX}/><use href="#${style === 'niji' && GLYPH2[t === 'K' && side ? 'OU' : t] ? 'h' : 'g'}${g}" ${GX}${guide ? ' transform="translate(16 20) scale(.68)"' : ''}/>${guide}`;
}
export const koma = (t, side = 0, style = S.set.koma) => `<svg class="k${t[0] === '+' ? ' pro' : ''}" viewBox="0 0 100 110" style="--s:${SIZE[t.replace('+', '')] || 1}" aria-hidden="true">${face(t, side, style)}</svg>`;
export const komaEl = (t, side, cls = '') => h('span', { class: 'kw ' + cls, svg: koma(t, side) });

const at = i => `translate(${(i % 9) * 100}%,${(i / 9 | 0) * 100}%)`;
export class Board {
  // o: flip, trays (true/false), coords, loose (king may be left in danger), names [先手,後手], can(side) -> may the user move it, onMove(m), onTap(i)
  constructor(o = {}) {
    this.o = { flip: false, trays: true, coords: S.set.coords, loose: false, names: ['', ''], can: () => true, ...o }; this.tok = 0; this.sel = null; this.busy = false; this.pc = new Map(); this.lastSq = [];
    this.cells = []; this.grid = h('div.grid', { role: 'grid', 'aria-label': '将棋盤' });
    for (let n = 0; n < 81; n++) { const c = h('button.c', { type: 'button', tabIndex: -1 }); if ([20, 23, 47, 50].includes(n)) c.classList.add('star'); this.grid.append(c); this.cells.push(c); }
    this.layer = h('div.pcs'); this.over = h('div.over'); this.marksEl = h('div.marks'); this.tTop = h('div.tray.far'); this.tBot = h('div.tray.bot');
    this.files = h('div.files', { 'aria-hidden': 'true' }); this.ranks = h('div.ranks', { 'aria-hidden': 'true' }); this.pop = null;
    this.box = h('div.gridbox', this.grid, this.marksEl, this.layer, this.over);
    this.el = h('div', { class: `bd skin-${S.set.board}${this.o.coords ? ' co' : ''}${this.o.trays ? ' tr' : ''}` }, this.o.trays && this.tTop, h('div.mid', this.files, this.box, this.ranks), this.o.trays && this.tBot);
    this.bind(); this.axes();
  }
  axes() { const f = this.o.flip; this.files.replaceChildren(...[...Array(9)].map((_, i) => h('span', ZEN[f ? 8 - i : i]))); this.ranks.replaceChildren(...[...Array(9)].map((_, i) => h('span', KAN[f ? 8 - i : i]))); }
  disp(i) { return this.o.flip ? 80 - i : i; }
  setFlip(f) { this.o.flip = f; this.clear(); this.axes(); this.show(this.st, this.lastSq); }
  up(side) { return (side === 0) !== this.o.flip; }
  tray(side) { return this.up(side) ? this.tBot : this.tTop; }

  show(st, last = []) {
    this.st = st; this.lastSq = last; this.unselect(true); this.pc.clear();
    this.layer.replaceChildren(...st.board.flatMap((p, i) => { if (!p) return []; const e = h('div', { class: 'p' + (this.up(p.s) ? '' : ' r'), svg: koma(p.t, p.s, this.o.style) }); e.style.transform = at(this.disp(i)); this.pc.set(i, e); return [e]; }));
    const chk = this.o.check !== false && S.set.check && inCheck(st, st.turn) ? kingAt(st, st.turn) : -1;
    this.cells.forEach((c, n) => { const i = this.disp(n), p = st.board[i]; c.dataset.i = i; c.className = 'c' + (c.classList.contains('star') ? ' star' : '') + (last.includes(i) ? ' last' : '') + (i === chk ? ' chk' : '') + (p && this.o.onMove && p.s === st.turn && this.o.can(p.s) ? ' mine' : ''); c.setAttribute('aria-label', sqName(i) + (p ? ` ${p.s ? '相手の' : ''}${LONG[p.t]}` : '')); });
    if (this.o.trays) this.drawTrays(); if (this.o.danger) this.danger();
  }
  drawTrays() {
    for (const s of [0, 1]) { const t = this.tray(s), hand = this.st.hands[s];
      t.replaceChildren(h('span.who', { 'data-s': s }, h('i', { class: 'mk' + (s ? ' w' : '') }), h('b', this.o.names[s] || (s ? '後手' : '先手'))), h('div.tp', ...HAND_ORDER.filter(k => hand[k]).map(k => h('button', { type: 'button', class: 'hp' + (this.up(s) ? '' : ' r') + (this.sel && this.sel.drop === k && s === this.st.turn ? ' sel' : ''), 'data-t': k, 'data-s': s, 'aria-label': `持ち駒 ${LONG[k]} ${hand[k]}枚` }, h('span', { class: 'kw', svg: koma(k, s, this.o.style) }), hand[k] > 1 && h('em', hand[k])))));
      t.classList.toggle('turn', this.st.turn === s && !this.o.quiet); }
  }
  danger() { this.box.querySelectorAll('.hot').forEach(e => e.remove()); this.st.board.forEach((p, i) => { if (p && this.o.can(p.s) && p.t !== 'K' && loose(this.st.board, i)) this.marksEl.append(this.markAt(i, 'hot')); }); }

  // ----- selecting -----
  unselect(quiet) { this.sel = null; this.closePop(); this.cells.forEach(c => c.classList.remove('sel', 'to', 'cap', 'risk')); if (!quiet && this.o.trays) this.drawTrays(); }
  select(s) {
    this.unselect(true); this.sel = s; const ms = legalMoves(this.st, false, this.o.loose, s); this.opts = ms;
    // with the helper on, squares where the piece would be lost are shown in red. The king is left out: looking after it is the player's job.
    const risk = this.o.danger && !(s.from != null && this.st.board[s.from].t === 'K') ? m => { const nx = apply(this.st, m), q = this.st.board[m.to]; return exchange(nx.board, m.to, nx.turn) - (q ? VALUE[q.t] : 0) >= 3; } : null;
    this.cells.forEach(c => { const i = +c.dataset.i; if (i === s.from) c.classList.add('sel'); const L = ms.filter(m => m.to === i); if (L.length) { c.classList.add(this.st.board[i] ? 'cap' : 'to'); if (risk && L.every(risk)) c.classList.add('risk'); } }); if (this.o.trays) this.drawTrays();
    if (this.o.onSelect) this.o.onSelect(s, ms);
  }
  tap(i) {
    if (this.busy) return; if (this.pop) { this.unselect(); return; } if (this.o.onTap) { this.o.onTap(i); if (!this.o.onMove) return; } if (!this.o.onMove) return;
    if (this.sel && this.go(i)) return; const p = this.st.board[i];
    if (p && p.s === this.st.turn && this.o.can(p.s) && !(this.sel && this.sel.from === i)) this.select({ from: i }); else this.unselect();
  }
  go(i) { const ms = this.opts.filter(m => m.to === i); if (!ms.length) return false; if (ms.length === 1) { const m = ms[0]; this.unselect(); this.o.onMove(m); } else this.askPromote(ms); return true; }
  tapHand(t, s) { if (this.busy || !this.o.onMove || s !== this.st.turn || !this.o.can(s)) return; if (this.sel && this.sel.drop === t) this.unselect(); else this.select({ drop: t }); }
  askPromote(ms) {
    this.closePop(); const m = ms.find(x => x.promote), n = this.disp(m.to), p = this.st.board[m.from], c = n % 9, r = n / 9 | 0;
    const b = (x, label) => h('button', { type: 'button', onclick: e => { e.stopPropagation(); this.unselect(); this.o.onMove(ms.find(q => !!q.promote === x)); } }, h('span', { class: 'kw', svg: koma(x ? '+' + p.t : p.t, p.s, this.o.style) }), h('span', label));
    this.pop = h('div.prom', { role: 'dialog', 'aria-label': '成りますか' }, b(true, '成る'), b(false, '成らない')); this.pop.style.left = Math.min(68, Math.max(32, (c + .5) * 11.111)) + '%'; this.pop.style.top = (r < 4 ? (r + 1.1) * 11.111 : (r - .1) * 11.111) + '%'; if (r >= 4) this.pop.classList.add('above'); this.box.append(this.pop);
  }
  closePop() { this.pop?.remove(); this.pop = null; }
  bind() {
    let d = null; const ghost = () => { const src = d.i != null ? this.pc.get(d.i) : d.el.querySelector('.kw'); if (!src) return null; const r = src.getBoundingClientRect(), g = src.cloneNode(true); g.classList.add('ghost'); if (d.i == null && d.el.classList.contains('r')) g.classList.add('r'); g.style.cssText = `width:${r.width}px;height:${r.height}px`; document.body.append(g); src.style.opacity = .25; d.src = src; d.w = r.width; d.h = r.height; return g; };
    const down = e => { if (e.button) return; const c = e.target.closest('.c,.hp'); if (!c || !this.el.contains(c)) return; d = { x: e.clientX, y: e.clientY, el: c, i: c.classList.contains('c') ? +c.dataset.i : null, t: c.dataset.t, s: +c.dataset.s, id: e.pointerId };
      const p = d.i != null && this.st.board[d.i]; d.drag = this.o.onMove && !this.busy && ((p && p.s === this.st.turn && this.o.can(p.s)) || (d.t && d.s === this.st.turn && this.o.can(d.s))); d.was = this.sel; };
    const move = e => { if (!d || !d.drag || e.pointerId !== d.id) return; const far = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (!d.g) { if (far < 9) return; d.g = ghost(); if (!d.g) { d = null; return; } this.select(d.i != null ? { from: d.i } : { drop: d.t }); if (d.i == null) { const n = this.tray(d.s).querySelector(`[data-t="${d.t}"] .kw`); if (n) { n.style.opacity = .25; d.src = n; } } }
      e.preventDefault(); d.g.style.transform = `translate(${e.clientX - d.w / 2}px,${e.clientY - d.h * .75}px)`; const o = this.cellAt(e.clientX, e.clientY - d.h * .25); if (o !== d.o) { this.cells.forEach(c => c.classList.toggle('hov', c === o)); d.o = o; } };
    const up = e => { if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (q.g) { q.g.remove(); if (q.src) q.src.style.opacity = ''; this.cells.forEach(c => c.classList.remove('hov')); const o = this.cellAt(e.clientX, e.clientY - q.h * .25); this.skip = true; setTimeout(() => this.skip = false, 60); this.noSlide = true; if (!(o && this.go(+o.dataset.i))) { this.noSlide = false; if (o && +o.dataset.i !== q.i) this.unselect(); } } };
    const cancel = () => { if (d && d.g) { d.g.remove(); if (d.src) d.src.style.opacity = ''; this.unselect(); } d = null; };
    this.el.addEventListener('pointerdown', down); addEventListener('pointermove', this.mv = move, { passive: false }); addEventListener('pointerup', this.upf = up); addEventListener('pointercancel', this.cn = cancel);
    this.el.addEventListener('click', e => { if (this.skip) return; const c = e.target.closest('.c,.hp'); if (!c) return; if (c.classList.contains('hp')) this.tapHand(c.dataset.t, +c.dataset.s); else this.tap(+c.dataset.i); });
  }
  destroy() { removeEventListener('pointermove', this.mv); removeEventListener('pointerup', this.upf); removeEventListener('pointercancel', this.cn); this.tok++; }
  cellAt(x, y) { const r = this.grid.getBoundingClientRect(), c = Math.floor((x - r.left) / r.width * 9), w = Math.floor((y - r.top) / r.height * 9); return c >= 0 && c < 9 && w >= 0 && w < 9 ? this.cells[w * 9 + c] : null; }

  // ----- moving a piece on screen; resolves false when interrupted -----
  async play(m, next, ms = S.set.speed) {
    const my = ++this.tok, s = this.st.turn, cap = this.st.board[m.to]; this.unselect(true); this.clear(); this.busy = true; let el, from; const box = this.layer.getBoundingClientRect(), cw = box.width / 9, ch = box.height / 9, n = this.disp(m.to), tx = (n % 9) * cw, ty = (n / 9 | 0) * ch;
    if (this.noSlide) { ms = Math.min(ms, 90); this.noSlide = false; }
    if (m.drop) { el = h('div', { class: 'p' + (this.up(s) ? '' : ' r'), svg: koma(m.drop, s, this.o.style) }); const src = this.o.trays && this.tray(s).querySelector(`[data-t="${m.drop}"]`); const r = src && src.getBoundingClientRect(); from = r ? [r.left + r.width / 2 - box.left - cw / 2, r.top + r.height / 2 - box.top - ch / 2] : [tx, this.up(s) ? box.height : -ch]; this.layer.append(el); }
    else { el = this.pc.get(m.from); const f = this.disp(m.from); from = [(f % 9) * cw, (f / 9 | 0) * ch]; }
    if (el && ms > 0) { el.classList.add('mv'); this.cells.forEach(c => { if (+c.dataset.i === m.from) c.classList.add('last'); });
      await this.anim(el, [{ transform: `translate(${from[0]}px,${from[1]}px)` }, { transform: `translate(${(from[0] + tx) / 2}px,${(from[1] + ty) / 2}px) scale(1.12)`, offset: .5 }, { transform: `translate(${tx}px,${ty}px)` }], ms, 'cubic-bezier(.45,.05,.4,1)'); }
    if (my !== this.tok) return false; clack();
    if (cap && this.o.trays && ms > 0 && cap.t !== 'K') { const ce = this.pc.get(m.to), tr = this.tray(s).querySelector('.tp').getBoundingClientRect(); if (ce && el) { el.style.transform = `translate(${tx}px,${ty}px)`; el.getAnimations?.().forEach(a => a.cancel()); ce.classList.add('mv'); this.anim(ce, [{ transform: `translate(${tx}px,${ty}px)`, opacity: 1 }, { transform: `translate(${tr.right - box.left - cw}px,${tr.top - box.top}px) scale(.8)`, opacity: .6 }], 260, 'ease-in').then(() => { if (my === this.tok) this.finish(next, m); }); await new Promise(r => setTimeout(r, 270)); if (my !== this.tok) return false; } }
    // a promoted piece turns over, so that the change is easy to notice
    if (m.promote && el && ms > 100 && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const T = `translate(${tx}px,${ty}px)`, np = next.board[m.to]; el.style.transform = T; el.getAnimations?.().forEach(a => a.cancel()); el.classList.add('mv'); await this.anim(el, [{ transform: T + ' scaleX(1)' }, { transform: T + ' scale(0,1.15)' }], 130, 'ease-in'); if (my !== this.tok) return false; if (np) el.innerHTML = koma(np.t, np.s, this.o.style); el.getAnimations?.().forEach(a => a.cancel()); await this.anim(el, [{ transform: T + ' scale(0,1.15)' }, { transform: T + ' scale(1)' }], 170, 'ease-out'); if (my !== this.tok) return false; }
    this.finish(next, m); this.busy = false; return true;
  }
  finish(next, m) { if (this.st !== next) this.show(next, m.drop ? [m.to] : [m.from, m.to]); }
  anim(el, frames, ms, easing) { try { return el.animate(frames, { duration: ms, easing, fill: 'forwards' }).finished.catch(() => {}); } catch { return new Promise(r => setTimeout(r, ms)); } }
  stop() { this.tok++; this.busy = false; }

  // ----- marks and arrows -----
  markAt(i, kind, text) { const n = this.disp(i), e = h('div', { class: 'm ' + kind }, text); e.style.transform = at(n); return e; }
  mark(list) { this.marksEl.append(...list.map(([i, k, t]) => this.markAt(i, k, t))); }
  clear() { this.marksEl.replaceChildren(); this.over.replaceChildren(); }
  arrows(list) {   // [from|null, to, cls]
    const P = i => { const n = this.disp(i); return [(n % 9) * 100 + 50, (n / 9 | 0) * 109 + 54.5]; };
    this.over.innerHTML = `<svg viewBox="0 0 900 981" preserveAspectRatio="none">${list.map(([f, t, c = '']) => { const b = P(t); if (f == null || f < 0) return `<circle class="ar ${c}" cx="${b[0]}" cy="${b[1]}" r="40" fill="none"/>`; const a = P(f), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, ex = b[0] - ux * 12, ey = b[1] - uy * 12, w = 24, hx = ex - ux * 38, hy = ey - uy * 38; return `<g class="ar ${c}"><path d="M${a[0] + ux * 26} ${a[1] + uy * 26}L${hx} ${hy}" fill="none"/><path class="hd" d="M${ex} ${ey}L${hx - uy * w} ${hy + ux * w}L${hx + uy * w} ${hy - ux * w}z"/></g>`; }).join('')}</svg>`;
  }
  hintMove(m, cls = '') { this.arrows([[m.drop ? null : m.from, m.to, cls]]); if (m.drop && this.o.trays) { const e = this.tray(this.st.turn).querySelector(`[data-t="${m.drop}"]`); e?.classList.add('glow'); } }
}
// a small still picture of a position (used in lists and lessons)
// a small picture of a position: one drawing instead of 81 cells, so that pages with many of them open quickly
const LINES = `<path d="${[1, 2, 3, 4, 5, 6, 7, 8].map(i => `M${i * 100} 0V972M0 ${i * 108}H900`).join('')}" fill="none" stroke="var(--wl)" stroke-width="3" opacity=".75"/>` + [[3, 3], [6, 3], [3, 6], [6, 6]].map(([x, y]) => `<circle cx="${x * 100}" cy="${y * 108}" r="8" fill="var(--wl)"/>`).join('');
export function mini(st, last = [], flip = false) {
  const style = S.set.koma; let x = ''; const d = i => flip ? 80 - i : i; for (const i of last) x += `<rect x="${d(i) % 9 * 100}" y="${(d(i) / 9 | 0) * 108}" width="100" height="108" fill="#ffe94a" opacity=".55"/>`; x += LINES;
  st.board.forEach((p, i) => { if (!p) return; const n = d(i), up = (p.s === 0) !== flip, k = (SIZE[p.t.replace('+', '')] || 1) * .982; x += `<g class="${p.t[0] === '+' ? 'q pro' : 'q'}" transform="translate(${n % 9 * 100 + 50} ${(n / 9 | 0) * 108 + 54}) ${up ? '' : 'rotate(180) '}scale(${k.toFixed(3)}) translate(-50 -55)">${face(p.t, p.s, style)}</g>`; });
  return h('div', { class: `bd skin-${S.set.board} mini` }, h('div.gridbox', h('div.grid'), h('div.pcs', { 'aria-hidden': 'true', svg: `<svg viewBox="0 0 900 972" width="100%" height="100%" preserveAspectRatio="none" style="display:block">${x}</svg>` })));
}
