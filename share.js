// A picture of a position to send to friends. It is drawn here on the phone and handed to the phone's own share menu; nothing is uploaded.
import { h, btn, sheet } from './ui.js';
import { S } from './store.js';
import { GLYPH, GLYPH2 } from './glyphs.js';
import { HAND_ORDER, ZEN, KAN } from './rules.js';
import { CONFIG } from './config.js';
export const pics = !CONFIG.off && !window.IppoHost && !window.Capacitor;   // the Android app has no way to hand over pictures yet
export const site = CONFIG.site || location.href.split('#')[0];
const W = 1080, H = 1350, CW = 90, CH = 97, BX = 135, BY = 300, SIZE = { K: 1, R: .97, B: .97, G: .94, S: .94, N: .9, L: .88, P: .84 }, WOOD = { kaya: ['#efc67d', '#e3b264', '#5a3f1b'], aka: ['#d9a06a', '#c98a52', '#5a3f1b'], matsu: ['#f7e3b4', '#eed39a', '#5a3f1b'], midori: ['#a9c79b', '#94b686', '#2d4a2c'] };
const BODY = 'M48.8 2.500q1.2-.6 2.4 0L83 16.800q2 1 2.4 3.200L96 98.500q.4 3.500-3.2 3.500H7.200Q3.6 102 4 98.500L14.6 20q.4-2.200 2.4-3.200z', SHADE = 'M49 6.500 82.5 21q2 1 2.4 3.200L97 103q.4 4-3.6 4H8.600Q4.6 107 5 103L17.1 24.200Q17.5 22 19.5 21L49 6.500q1-.5 2 0z', EDGE = 'M4 98.500q-.4 3.500 3.2 3.500h85.600q3.6 0 3.2-3.500l-.6-4.200q-.2 2.700-3 2.700H7.600q-2.8 0-3-2.700z';
function piece(x, t, s, cx, cy, up, k = CW / 100) {
  const key = t === 'K' && s ? 'OU' : t, d = (S.set.koma === 'niji' && GLYPH2[key]) || GLYPH[key], z = k * .982 * (SIZE[t.replace('+', '')] || 1), P = p => new Path2D(p); x.save(); x.translate(cx, cy); if (!up) x.rotate(Math.PI); x.scale(z, z); x.translate(-50, -55);
  x.fillStyle = '#3a250857'; x.fill(P(SHADE)); const g = x.createLinearGradient(0, 0, 25, 110); g.addColorStop(0, '#fdebc1'); g.addColorStop(1, '#ecc77f'); x.fillStyle = g; x.fill(P(BODY)); x.fillStyle = '#a9772f8c'; x.fill(P(EDGE)); x.fillStyle = t[0] === '+' ? '#b8231a' : '#1b130a'; x.fill(P(d)); x.restore();
}
const font = (x, w, px, f, t, max) => { do x.font = `${w} ${px}px "${f}",sans-serif`; while (max && x.measureText(t).width > max && --px > 18); return px; };
function lines(x, t, max) { const out = []; let l = ''; for (const c of t) { if (x.measureText(l + c).width > max && !'、。！？）」'.includes(c)) { out.push(l); l = ''; } l += c; } if (l) out.push(l); return out; }
// o: st, last, arrow [from|null, to], flip, title, sub, names [first, second], bare (leave out the pieces the defender could still use)
export async function picture(o) {
  const c = h('canvas', { width: W, height: H }), x = c.getContext('2d'), st = o.st, disp = i => o.flip ? 80 - i : i, [w1, w2, wl] = WOOD[S.set.board] || WOOD.kaya, ctr = i => { const n = disp(i); return [BX + (n % 9 + .5) * CW, BY + ((n / 9 | 0) + .5) * CH]; };
  const all = (o.title || '') + (o.sub || '') + '歩み将棋　無料の将棋アプリ先手後手あなた相手攻め方玉方' + ZEN + KAN; try { await Promise.all([document.fonts.load('800 60px "Ippo Head"', all), document.fonts.load('700 34px "Ippo UI"', all)]); } catch {}
  x.fillStyle = '#e6ead0'; x.fillRect(0, 0, W, H); x.fillStyle = '#606e2812'; for (let y = 0; y < H; y += 9) x.fillRect(0, y, W, 3);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#1f2430'; font(x, 800, 72, 'Ippo Head', o.title, 980); x.fillText(o.title, W / 2, 104); x.fillStyle = '#4a5142'; font(x, 700, 34, 'Ippo UI', ''); lines(x, o.sub || '', 960).slice(0, 2).forEach((l, i, a) => x.fillText(l, W / 2, (a.length > 1 ? 156 : 172) + i * 44));
  const g = x.createLinearGradient(0, BY, 160, BY + 9 * CH); g.addColorStop(0, w1); g.addColorStop(1, w2); x.fillStyle = '#0000002e'; x.fillRect(BX + 6, BY + 9, 9 * CW, 9 * CH); x.fillStyle = g; x.fillRect(BX, BY, 9 * CW, 9 * CH);
  for (const i of o.last || []) { const n = disp(i); x.fillStyle = '#ffe94a8c'; x.fillRect(BX + n % 9 * CW, BY + (n / 9 | 0) * CH, CW, CH); }
  x.strokeStyle = wl; x.lineWidth = 2; x.beginPath(); for (let i = 1; i < 9; i++) { x.moveTo(BX + i * CW, BY); x.lineTo(BX + i * CW, BY + 9 * CH); x.moveTo(BX, BY + i * CH); x.lineTo(BX + 9 * CW, BY + i * CH); } x.stroke(); x.lineWidth = 6; x.strokeRect(BX, BY, 9 * CW, 9 * CH); x.fillStyle = wl; for (const [a, b] of [[3, 3], [6, 3], [3, 6], [6, 6]]) { x.beginPath(); x.arc(BX + a * CW, BY + b * CH, 6, 0, 7); x.fill(); }
  x.fillStyle = '#4a5142'; font(x, 700, 24, 'Ippo UI', ''); for (let i = 0; i < 9; i++) { x.textAlign = 'center'; x.fillText(ZEN[o.flip ? 8 - i : i], BX + (i + .5) * CW, BY - 12); x.fillText(KAN[o.flip ? 8 - i : i], BX + 9 * CW + 24, BY + (i + .5) * CH + 9); }
  st.board.forEach((p, i) => { if (p) piece(x, p.t, p.s, ...ctr(i), (p.s === 0) !== !!o.flip); });
  if (o.arrow) { const b = ctr(o.arrow[1]); x.strokeStyle = x.fillStyle = '#1f7a48'; x.globalAlpha = .85; if (o.arrow[0] == null) { x.lineWidth = 11; x.beginPath(); x.arc(...b, 38, 0, 7); x.stroke(); } else { const a = ctr(o.arrow[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], e = [b[0] - u[0] * 10, b[1] - u[1] * 10], q = [e[0] - u[0] * 36, e[1] - u[1] * 36]; x.lineWidth = 16; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0] + u[0] * 26, a[1] + u[1] * 26); x.lineTo(...q); x.stroke(); x.beginPath(); x.moveTo(...e); x.lineTo(q[0] - u[1] * 24, q[1] + u[0] * 24); x.lineTo(q[0] + u[1] * 24, q[1] - u[0] * 24); x.fill(); } x.globalAlpha = 1; }
  for (const s of [0, 1]) { const low = (s === 0) !== !!o.flip, y = low ? BY + 9 * CH + 46 : BY - 78; if (!low && o.bare) continue; x.textAlign = 'left'; x.fillStyle = '#1f2430'; font(x, 700, 28, 'Ippo UI', ''); x.fillText((s ? '△' : '▲') + (o.names ? o.names[s] : s ? '後手' : '先手'), BX, y + 10); let px = BX + 9 * CW - 40; for (const t of HAND_ORDER.filter(k => st.hands[s][k]).reverse()) { const n = st.hands[s][t]; if (n > 1) { x.textAlign = 'right'; x.fillStyle = '#1f2430'; font(x, 700, 28, 'Ippo UI', ''); x.fillText(String(n), px + 40, y + 12); px -= x.measureText(String(n)).width + 8; } piece(x, t, s, px, y, low, .72); px -= 78; } }
  x.fillStyle = '#2c4494'; x.fillRect(0, H - 88, W, 88); x.fillStyle = '#e6a01c'; for (let i = 0; i < W; i += 36) x.fillRect(i, H - 88, 20, 5); piece(x, 'P', 0, 62, H - 41, true, .68); x.textAlign = 'left'; x.fillStyle = '#fff'; font(x, 800, 40, 'Ippo Head', ''); x.fillText('歩み将棋', 112, H - 28); x.textAlign = 'right'; font(x, 700, 28, 'Ippo UI', ''); x.fillText(site.replace(/^https?:\/\/|\/$/g, ''), W - 34, H - 31);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
// hands the picture over; where that is not possible it is shown, to be kept with a long press or the button
export async function send(o, text, name = 'ayumi-shogi.png') {
  const b = await picture(o); if (!b) return; const f = new File([b], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f], text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  const u = URL.createObjectURL(b); await sheet({ title: '画像ができたよ', body: h('div', h('img.shp', { src: u, alt: o.title }), h('p.small.sub', '画像を長押しするか、下のボタンで保存できるよ。'), h('a.btn.pri.w', { href: u, download: name }, h('span', '画像を保存する'))), actions: [['とじる', 0, 'sub']] }); setTimeout(() => URL.revokeObjectURL(u), 3000);
}
