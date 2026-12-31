// The music switch: which piece on which screen, how loud, and silence as soon as the app is not in front.
// The pieces and the instruments are in bgm.js, which is fetched only when somebody turns the music on. It is off at first: nobody should be surprised by it on a train.
import { h, icon, toast } from './ui.js';
import { S, save } from './store.js';
import { audio, unlock } from './board.js';
const LOUD = [0, .25, .55, 1.1], NAMES = ['なし', '小', '中', '大'], THINK = new Set(['game', 'vs', 'review', 'puzzle', 'rush', 'model', 'edit']), times = { board: 0, rest: 0 };   // where people think over a board, the quiet version is played
let B = null, asked = false, now = null, want = 'rest', still = false, later = 0;
const fade = sec => { const x = now; if (!x) return; now = null; clearInterval(x.timer); x.g.gain.setTargetAtTime(0, audio().currentTime, sec / 4); setTimeout(() => { x.p.stop(); x.g.disconnect(); }, sec * 1000 + 100); };
function play() {
  const ac = audio(), v = still ? 0 : LOUD[S.set.bgm | 0] || 0; if (!v) return fade(.6); if (!ac || ac.state !== 'running' || document.hidden) return;   // a browser lets nothing sound before the first touch: then board.js wakes the sound up, and this runs again
  if (!B) { if (!asked) { asked = true; import('./bgm.js').then(m => { B = m; play(); }, () => { asked = false; }); } return; }
  if (now && now.name === want) { now.g.gain.setTargetAtTime(v, ac.currentTime, .12); return; }
  const first = !now, g = ac.createGain(); fade(1.6); g.gain.value = 0; g.connect(ac.destination); g.gain.setTargetAtTime(v, ac.currentTime, first ? .1 : .5);
  const p = B.piece(ac, g, want, { seed: Date.now() % 1e6, first: times[want]++, at: ac.currentTime + (first ? .25 : 1.3) }), go = () => p.step(ac.currentTime + 6).catch(e => console.error(e)); now = { name: want, g, p, timer: setInterval(go, 700) }; go();
}
// called by every change of screen
export function music(screen) { const w = THINK.has(screen) ? 'board' : 'rest'; if (w === want) return; want = w; clearTimeout(later); later = setTimeout(play, 400); }
export const hush = on => { still = on; play(); };   // while an advertisement is on the screen
addEventListener('ippo-audio', play);
document.addEventListener('visibilitychange', () => { const ac = audio(); if (!ac) return; if (document.hidden) { if (now) ac.suspend(); } else if (ac.state !== 'running') ac.resume().then(play, () => {}); });
const set = v => { S.set.bgm = v; if (v) S.set.loud = v; save(); unlock(); play(); };
// the four buttons in the settings, and the button on 対局 that turns the music on and off
export function musicPick() { const e = h('div.seg', { role: 'group', 'aria-label': 'BGMの大きさ' }), draw = () => e.replaceChildren(...NAMES.map((t, v) => h('button', { type: 'button', class: (S.set.bgm | 0) === v ? 'on' : '', 'aria-pressed': String((S.set.bgm | 0) === v), onclick: () => { set(v); draw(); } }, t))); draw(); return e; }
export function musicBtn() {
  const e = h('button.btn.s.mus', { type: 'button', onclick: () => { const on = !S.set.bgm; set(on ? S.set.loud || 2 : 0); draw(); if (on && !S.tips.bgm) { S.tips.bgm = 1; save(); toast('BGMをつけたよ。大きさは「設定」でえらべるよ'); } } });
  const draw = () => { const on = !!S.set.bgm; e.classList.toggle('on', on); e.setAttribute('aria-pressed', String(on)); e.replaceChildren(icon(on ? 'note' : 'mute'), h('span', on ? 'BGMオン' : 'BGMオフ')); }; draw(); return e;
}
