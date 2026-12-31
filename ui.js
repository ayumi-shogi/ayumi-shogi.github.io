// Small DOM helpers, icons, dialogs.
export const $ = (s, r = document) => r.querySelector(s);
// replaceChildren that skips empty values, so screens can write `condition && element`
if (typeof Element !== 'undefined') { const rc = Element.prototype.replaceChildren; Element.prototype.replaceChildren = function (...k) { return rc.apply(this, k.flat().filter(x => x != null && x !== false)); }; }
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props != null && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'svg') e.innerHTML = v; else if (k === 'style') e.style.cssText = v; else if (k === 'class') e.className += ' ' + v;
    else if (k in e && k !== 'list' && k !== 'role' && !k.startsWith('aria')) e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  add(e, kids); return e;
}
export function add(e, kids) { for (const k of [].concat(kids)) if (Array.isArray(k)) add(e, k); else if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k)); return e; }
// text with ruby: 'こまの[前/まえ]' and **bold**
export function rich(t, tag = 'span') {
  const e = document.createElement(tag);
  for (const part of String(t).split(/(\*\*.+?\*\*|\[[^\]/]+\/[^\]]+\]|\n)/)) {
    if (!part) continue; let m;
    if (part === '\n') e.append(document.createElement('br'));
    else if ((m = part.match(/^\*\*(.+)\*\*$/))) { const b = rich(m[1], 'b'); e.append(b); }
    else if ((m = part.match(/^\[([^\]/]+)\/([^\]]+)\]$/))) { const r = document.createElement('ruby'); r.append(m[1]); const y = document.createElement('rt'); y.textContent = m[2]; r.append(y); e.append(r); }
    else e.append(part);
  }
  return e;
}
const I = {
  learn: '<path d="M12 3.2 18.6 6l1.9 14.6h-17L5.4 6z"/><path d="M8.6 11h6.8M12 8.4v8.2M9 16.6h6"/>', quiz: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  play: '<path d="M3.5 3.5h17v17h-17zM3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>', log: '<path d="M4 4v16h16"/><path d="m7.5 15 3.6-4.6 3.4 2.8 5-7"/>', me: '<circle cx="12" cy="8" r="4"/><path d="M4.4 20.4c.7-4.2 3.7-6.4 7.6-6.4s6.9 2.2 7.6 6.4"/>',
  back: '<path d="M15 4.5 7.5 12l7.5 7.5"/>', close: '<path d="m5.5 5.5 13 13M18.5 5.500l-13 13"/>', next: '<path d="m9 4.5 7.5 7.500L9 19.5"/>', check: '<path d="m4.5 12.5 5 5 10-11"/>', lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.5"/>',
  ask: '<path d="M4 4.2h16v11.6h-8.6L6.6 20v-4.2H4z"/><path d="M9.8 8.4a2.3 2.3 0 1 1 3.4 2.1c-.8.4-1.200.8-1.200 1.500M12 13.500v.1"/>',
  bulb: '<path d="M9 17.500h6M10 20.500h4M12 3.500a6 6 0 0 0-3.6 10.800c.6.5.9 1.3.9 2.200v1h5.400v-1c0-.9.3-1.7.9-2.200A6 6 0 0 0 12 3.500z"/>', undo: '<path d="M8.5 5 4 9.5 8.5 14"/><path d="M4.5 9.500h9a6 6 0 0 1 0 11.500H9"/>', flip: '<path d="M7 4v15M3.5 15.5 7 19l3.5-3.500M17 20V5M13.5 8.5 17 5l3.5 3.5"/>',
  flag: '<path d="M6 21V4M6 4.500h11.500L15 8.500l2.5 4H6"/>', gear: '<path d="M4 7h9M17.5 7H20M4 17h2.5M11 17h9M4 12h3.5M12 12h8"/><circle cx="15.2" cy="7" r="2.3"/><circle cx="8.7" cy="17" r="2.3"/><circle cx="9.8" cy="12" r="2.2"/>', book: '<path d="M12 6.500C9.5 4.6 6.5 4.3 3.5 4.800v14c3-.5 6-.2 8.5 1.7 2.5-1.9 5.5-2.2 8.5-1.700v-14c-3-.5-6-.2-8.5 1.700zM12 6.500v14"/>',
  flame: '<path d="M12 3c.6 3.6 5.8 5.5 5.8 11a5.8 5.8 0 0 1-11.6 0c0-2.3 1.1-3.9 2.4-5 .2 1.5.8 2.3 1.7 2.700C10 8.6 10.3 5.4 12 3z"/>', star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.900L3.5 9.700l5.9-.8z"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.300l3.5 2"/>',
  share: '<circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.300 10.700l6.900-3.900M8.300 13.300l6.900 3.900"/>',
  redo: '<path d="M19.5 5v5h-5"/><path d="M19 10a7.5 7.5 0 1 0 .8 4.5"/>', copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.500V5.500a1.5 1.5 0 0 0-1.5-1.500H5.500A1.5 1.5 0 0 0 4 5.500V14a1.5 1.5 0 0 0 1.5 1.500h3"/>', trash: '<path d="M4.5 6.500h15M9.5 6V4h5v2M6.5 6.500l1 14h9l1-14M10.3 10v7M13.7 10v7"/>', people: '<circle cx="8.5" cy="8.5" r="3.3"/><circle cx="16.5" cy="9.5" r="2.6"/><path d="M2.5 19.500c.5-3.5 2.9-5.3 6-5.300s5.5 1.8 6 5.300M16 14.500c2.9-.2 5 1.5 5.5 4.5"/>',
  ticket: '<path d="M3.500 7h17v3.300a1.900 1.900 0 0 0 0 3.400V17h-17v-3.300a1.900 1.900 0 0 0 0-3.400z"/><path d="M14.500 7.500v1.600M14.500 11.200v1.600M14.500 14.900v1.600"/>',
  video: '<rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m10.200 9.200 4.800 2.800-4.800 2.800z" fill="currentColor"/>',
  heart: '<path d="M12 20.5C7 16.9 3.5 13.6 3.5 9.4A4.5 4.5 0 0 1 12 7.2a4.5 4.5 0 0 1 8.5 2.2c0 4.2-3.5 7.5-8.5 11.1z"/>',
  note: '<path d="M9.200 17.800V6l10.300-2.200v11.800"/><circle cx="6.700" cy="17.800" r="2.500"/><circle cx="17" cy="15.600" r="2.500"/>', mute: '<path d="M9.200 17.800v-6.600M9.200 6.500V6l10.300-2.200v11.300"/><circle cx="6.700" cy="17.800" r="2.500"/><path d="m4 4 16.500 16.500"/>',
  first: '<path d="M18.5 5 11 12l7.5 7M6 5v14"/>', last: '<path d="m5.5 5 7.5 7-7.5 7M18 5v14"/>', shield: '<path d="M12 3.5 19.5 6v6c0 4.6-3.2 7.4-7.5 9-4.3-1.6-7.5-4.4-7.5-9V6z"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
};
export const icon = (n, cls = '') => h('span', { class: 'ic ' + cls, 'aria-hidden': 'true', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${I[n] || ''}</svg>` });
export const btn = (label, onclick, cls = '', ic) => h('button', { type: 'button', class: 'btn ' + cls, onclick }, ic && icon(ic), h('span', label));
export const iconBtn = (ic, label, onclick, cls = '') => h('button', { type: 'button', class: 'ib ' + cls, 'aria-label': label, title: label, onclick }, icon(ic));
export function head(title, onback, ...right) { return h('header.top', onback && iconBtn('back', 'もどる', onback), h('h1', title), h('div.sp'), ...right); }

let layer = [];   // open sheets, topmost last
export function closeSheets() { for (const l of layer.slice().reverse()) l.end(undefined, true); }
export function closeTop() { const l = layer.at(-1); if (!l) return false; if (l.dismiss) l.end(); return true; }   // for the back button of the phone
// bottom sheet; actions: [label, value, class]. resolves with the value (undefined when dismissed)
export function sheet({ title, body, actions = [], dismiss = true, wide, cls, above }) {   // above: leave this many pixels at the bottom free (the button bar)
  return new Promise(done => {
    const from = document.activeElement; let shut = false, cw = null;
    const end = (v, fast) => { if (shut) return; shut = true; layer = layer.filter(x => x !== me); cw?.destroy(); if (fast) w.remove(); else { w.classList.add('out'); setTimeout(() => w.remove(), 170); } removeEventListener('keydown', key); if (from && from.isConnected && from !== document.body) from.focus({ preventScroll: true }); done(v); };
    const key = e => { if (e.key === 'Escape' && dismiss && layer.at(-1) === me) end(); }, me = { end, dismiss };
    const box = h('div.sheet' + (cls ? '.' + cls : ''), { role: 'dialog', 'aria-modal': 'true' }, dismiss && h('i.grip', { 'aria-hidden': 'true' }), title && h('h2', title), typeof body === 'string' ? rich(body, 'p') : typeof body === 'function' ? body(end) : body,
      actions.length ? h('div.acts' + (wide ? '.col' : ''), actions.map(([l, v, c]) => btn(l, () => end(v), c || 'sub'))) : null);
    const w = h('div.veil', { style: above ? `bottom:${above}px;align-items:flex-end` : null, onclick: e => { if (e.target === w && dismiss) end(); } }, box); document.body.append(w); layer.push(me); addEventListener('keydown', key); box.querySelector('button:not(.c)')?.focus({ preventScroll: true });
    if (dismiss) { pull(box, end); try { if (window.CloseWatcher) { cw = new CloseWatcher(); cw.onclose = () => { cw = null; end(); }; } } catch {} }   // CloseWatcher: the back gesture on Android closes the sheet, not the page
  });
}
// drag a sheet down to close it
function pull(box, end) {
  let y0 = null, dy = 0, t0 = 0; const stop = () => { box.style.transition = ''; if (dy > 110 || (dy > 34 && dy / (performance.now() - t0) > .55)) end(); else box.style.transform = ''; y0 = null; dy = 0; };
  box.addEventListener('touchstart', e => { y0 = e.touches.length === 1 && box.scrollTop <= 0 && !e.target.closest('textarea,input,.bd,pre') ? e.touches[0].clientY : null; dy = 0; t0 = performance.now(); }, { passive: true });
  box.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy <= 0 || box.scrollTop > 0) { if (box.style.transform) box.style.transform = ''; if (dy < -6) y0 = null; dy = Math.max(0, dy); return; } if (e.cancelable) e.preventDefault(); box.style.transition = 'none'; box.style.transform = `translateY(${dy}px)`; }, { passive: false });
  box.addEventListener('touchend', () => { if (y0 != null) stop(); }); box.addEventListener('touchcancel', () => { if (y0 != null) { dy = 0; stop(); } });
}
export const ask = (title, body, yes, no = 'やめる', cls = '') => sheet({ title, body, actions: [[no, false, 'sub'], [yes, true, cls || 'pri']] });
export function toast(t) { const e = h('div.toast', { role: 'status' }, t); document.body.append(e); setTimeout(() => e.classList.add('out'), 2200); setTimeout(() => e.remove(), 2600); }
// a short shower of petals when there is something to be proud of
export function cheer(n = 30) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return; const box = h('div.cheer', { 'aria-hidden': 'true' }), C = ['#f7b7c4', '#f2879c', '#ffd9a0', '#e6a01c', '#ffffff'];
  for (let i = 0; i < n; i++) { const e = h('i'), w = 9 + Math.random() * 9; e.style.cssText = `left:${Math.random() * 100}%;width:${w}px;height:${w * .8}px;background:${C[i % C.length]}`; box.append(e); e.animate([{ transform: 'translate(0,-8vh) rotate(0deg)' }, { transform: `translate(${(Math.random() - .5) * 36}vw,108vh) rotate(${300 + Math.random() * 600}deg)` }], { duration: 1900 + Math.random() * 1500, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.3,.75,1)', fill: 'both' }); }
  document.body.append(box); setTimeout(() => box.remove(), 4300);
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const pick = a => a[Math.random() * a.length | 0];
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export async function copy(t) { if (window.IppoHost?.copy) try { if (window.IppoHost.copy(t)) { toast('コピーしました'); return true; } } catch {} try { await navigator.clipboard.writeText(t); toast('コピーしました'); return true; } catch { await sheet({ title: 'コピーできませんでした', body: () => h('textarea.ta', { value: t, rows: 8, readOnly: true, onfocus: e => e.target.select() }), actions: [['とじる', 1]] }); return false; } }
