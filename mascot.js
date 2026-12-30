// いっぽ: a pawn who wants to become a と金. Original character, drawn here.
import { h } from './ui.js';
import { GLYPH } from './glyphs.js';
let n = 0;
export function ippo(mood = 'smile', gold = false) {
  const id = 'ip' + n++, INK = '#2a1a0a';
  const eye = { smile: `<ellipse cx="44" cy="70" rx="5.4" ry="7"/><ellipse cx="76" cy="70" rx="5.4" ry="7"/><circle cx="46" cy="67" r="2" fill="#fff"/><circle cx="78" cy="67" r="2" fill="#fff"/>`,
    joy: `<path d="M37 72q7-10 14 0M69 72q7-10 14 0" fill="none" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/>`,
    think: `<ellipse cx="46" cy="67" rx="5.4" ry="7"/><ellipse cx="78" cy="67" rx="5.4" ry="7"/><circle cx="48.5" cy="63" r="2.2" fill="#fff"/><circle cx="80.5" cy="63" r="2.2" fill="#fff"/><path d="M36 56q7-4 13-1M71 52q8-3 13 2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    oops: `<ellipse cx="44" cy="71" rx="5" ry="6.5"/><ellipse cx="76" cy="71" rx="5" ry="6.5"/><circle cx="45.5" cy="69" r="1.8" fill="#fff"/><circle cx="77.5" cy="69" r="1.8" fill="#fff"/><path d="M35 58q8-1 14-6M85 58q-8-1-14-6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M99 44q7 9 0 14-7-5 0-14z" fill="#6fb3e0"/>` }[mood] || '';
  const mouth = { smile: `<path d="M53 82q7 7 14 0" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`, joy: `<path d="M50 80h20q-1 12-10 12t-10-12z" fill="#8f2a1c"/><path d="M54.5 88.500q5.5-3 11 0-2 3.5-5.5 3.500t-5.5-3.500z" fill="#f08a76"/>`, think: `<path d="M54 84q6 2.5 12-1.5" fill="none" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>`, oops: `<path d="M53 87q3.5-5 7 0t7 0" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>` }[mood] || '';
  const arm = mood === 'joy' ? `<path d="M17 74Q4 62 8 46M103 74q13-12 9-28" class="a"/>` : mood === 'think' ? `<path d="M15 88q-9 8-5 16M106 90q4 12-22 5" class="a"/>` : `<path d="M15 84Q3 92 6 103M105 84q12 8 9 19" class="a"/>`;
  const svg = `<svg viewBox="0 0 120 134" class="ippo ${mood}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="${gold ? '#ffe28a' : '#ffeec6'}"/><stop offset="1" stop-color="${gold ? '#eeb02c' : '#edc479'}"/></linearGradient></defs>
  <ellipse cx="60" cy="129" rx="40" ry="4.5" fill="#000" opacity=".14"/><path d="M44 118v8M76 118v8" stroke="var(--limb,${INK})" stroke-width="7" stroke-linecap="round"/><g fill="none" stroke="var(--limb,${INK})" stroke-width="6.5" stroke-linecap="round">${arm.replace(/class="a"/g, '')}</g>
  <path d="M57 6.500q3-1.6 6 0L95 23q3.5 2 4.2 6l11.3 83q.7 7-6.5 7H16q-7.2 0-6.5-7l11.3-83q.7-4 4.2-6z" fill="url(#${id})" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M11.5 104.500h97l1 7.500q.4 5-5 5H15.500q-5.4 0-5-5z" fill="${gold ? '#c98412' : '#c4923f'}" opacity=".5"/>
  <g transform="translate(36.5 6) scale(.47)" fill="${gold ? '#b8231a' : INK}"><path d="${GLYPH[gold ? '+P' : 'P']}"/></g>
  <path d="M19.3 47.500q41 9 81.4 0l1.1 8q-41.8 9.5-83.6 0z" fill="#cf3426"/><path d="M99 49l15-7-3 9 7 6-17-1z" fill="#cf3426" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <g fill="${INK}" transform="translate(0 4)">${eye}</g><g transform="translate(0 4)">${mouth}<ellipse cx="32" cy="81" rx="6" ry="3.8" fill="#f0906f" opacity=".7"/><ellipse cx="88" cy="81" rx="6" ry="3.8" fill="#f0906f" opacity=".7"/></g>
  ${gold ? '<path d="M14 14l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.500zM106 86" fill="#ffd34d" stroke="#a96f06" stroke-width="1.5"/>' : ''}</svg>`;
  return h('div', { class: 'mas', svg: svg.replace(/(\.\d)00\b/g, '$1') });
}
