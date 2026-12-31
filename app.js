// Start-up and navigation. Every screen is a module with render(root, arg) and may return a clean-up function.
import { $, h, icon, closeSheets, closeTop, toast } from './ui.js';
import { S, srsDue, save } from './store.js';
import { defs } from './board.js';
import { startSync } from './sync.js';
import { setEasy } from './words.js';
import { music } from './music.js';
const TABS = [['learn', '学ぶ'], ['quiz', '問題'], ['play', '対局'], ['log', '記録'], ['me', 'マイページ']];
const FULL = new Set(['lesson', 'game', 'puzzle', 'review', 'welcome', 'rush', 'coord', 'model', 'edit', 'tour', 'vs']);
const FREE = new Set(['welcome', 'support', 'testers', 'puzzle', 'vs']);   // opens from a link even before the first start (a problem sent by a friend, for example)
const load = { learn: () => import('./learn.js'), lesson: () => import('./lesson.js'), quiz: () => import('./quiz.js'), puzzle: () => import('./puzzle.js'), rush: () => import('./puzzle.js'), dojo: () => import('./dojo.js'), coord: () => import('./dojo.js'), play: () => import('./play.js'), game: () => import('./game.js'), log: () => import('./log.js'), review: () => import('./review.js'), me: () => import('./me.js'), rules: () => import('./guide.js'), words: () => import('./guide.js'), zukan: () => import('./zukan.js'), models: () => import('./model.js'), model: () => import('./model.js'), edit: () => import('./edit.js'), set: () => import('./me.js'), about: () => import('./me.js'), open: () => import('./learn.js'), welcome: () => import('./welcome.js'), tour: () => import('./tour.js'), support: () => import('./support.js'), testers: () => import('./support.js'), vs: () => import('./net.js') };
let clean = null, seq = 0, now = '';
export const go = (to, replace) => { const u = '#' + to; if (location.hash === u) return route(); if (replace) { history.replaceState(null, '', u); route(); } else location.hash = u; };
export const back = to => go(to, true);
export function theme() { const r = document.documentElement, m = S.set.mode; if (m === 'auto') delete r.dataset.mode; else r.dataset.mode = m; r.classList.toggle('big', !!S.set.big); requestAnimationFrame(bars); }
// the bars of the phone take the colours of the page (IppoHost exists only in the Android app)
function bars() { const hex = e => { const m = getComputedStyle(e).backgroundColor.match(/\d+/g); return m ? '#' + m.slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('') : '#e6ead0'; }, c = hex(document.body), n = $('#nav'); $('meta[name=theme-color]').content = c; window.IppoHost?.bars(c, n && !n.hidden ? hex(n) : c, parseInt(c.slice(1, 3), 16) > 127); }
// back button of the phone: close a sheet, leave the screen, go to the first tab; false = nothing left to do
window.ippoBack = () => { if (closeTop()) return true; if ((now === 'welcome' && !S.start) || now === 'learn') return false; const b = FULL.has(now) || parent[now] ? $('#main header .ib') : null; if (b) b.click(); else go('learn', true); return true; };
export function drawNav(tab) {
  const due = srsDue().length; $('#nav').replaceChildren(h('div', TABS.map(([k, t]) => h('button', { type: 'button', class: k === tab ? 'on' : '', 'aria-current': k === tab ? 'page' : null, onclick: () => go(k) }, icon(k), t, k === 'quiz' && due > 0 && h('span.dot', { 'aria-label': `復習${due}問` }, due > 99 ? '99+' : due)))));
}
const parent = { open: 'learn', dojo: 'quiz', rules: 'learn', words: 'learn', zukan: 'learn', models: 'quiz', set: 'me', about: 'me', support: 'me', testers: 'me' };
async function route() {
  const my = ++seq; let [name, ...rest] = (location.hash.slice(1) || 'learn').split('-'); const arg = rest.join('-'); if (!load[name]) name = 'learn'; if (!S.start && !FREE.has(name)) name = 'welcome';
  let mod; try { mod = await load[name](); } catch (e) { console.error(e); if (my !== seq) return; $('#main').replaceChildren(h('div.wrap', h('p.card.mt2', '画面を読み込めませんでした。もう一度開いてください。'))); return; } if (my !== seq) return;
  closeSheets(); if (clean) { try { clean(); } catch (e) { console.error(e); } clean = null; } const full = FULL.has(name) || !S.start, main = $('#main'); $('#nav').hidden = full; if (!full) drawNav(parent[name] || name); bars();
  const root = h('div.wrap'); main.className = 's-' + name; main.replaceChildren(root); main.scrollTop = 0; now = name; music(name); const c = await mod.render(root, arg, name); if (my === seq) clean = typeof c === 'function' ? c : null; else if (typeof c === 'function') c();
}
setEasy(() => !!S.start && ['u1l1', 'u3l1'].includes(S.start.from)); addEventListener('hashchange', route); defs(); theme(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
route();
// the browser version has just switched to a newer one (app/site/update.js and sw.js)
try { const q = /[?&]up=/.test(location.search), k = 'ippo-up'; if (q) history.replaceState(null, '', location.pathname + location.hash); if (q || sessionStorage.getItem(k)) { sessionStorage.removeItem(k); setTimeout(() => toast('新しい版になったよ'), 700); } } catch {}
startSync(() => { theme(); if (!FULL.has(now) || now === 'welcome') { if (now === 'welcome') go('learn', true); else route(); } });
