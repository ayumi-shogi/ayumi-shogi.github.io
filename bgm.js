// The music (BGM): two pieces of our own and the instruments that play them. There are no sound files: every string and every breath is worked out on the device,
// in a worker, so that nothing on the screen stutters. music.js decides when it plays. The pieces never run in exactly the same way twice.
const hz = m => 440 * 2 ** ((m - 69) / 12), SR = 32000, TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rest = () => new Promise(r => setTimeout(r));

// ----- instruments -----
// A plucked string of a koto: overtones, each with a quick loud start and a long quiet rest, the nail on the string and the knock of the wooden body. Shaped after measurements of real strings.
export function pluck(m, { t = 4.5, q = .7, tilt = .6, edge = 9, wob = 8, nail = .12, knock = .05, max = 4.5 } = {}) {
  const f = hz(m), R = rng(m * 7919 + 11), n = Math.min(max, t * 1.3) * SR | 0, y = new Float32Array(n), sc = (293 / f) ** .3;
  for (let k = 1; k <= 30; k++) {
    const fk = k * f * Math.sqrt(1 + 1.9e-4 * k * k); if (fk > 12000) break; const d = 1 + (k / 7.7) ** 2, ph = R() * TAU, sh = Math.min(.97, q + (k - 1) * .012);
    const db = (k < 9 ? -(k - 1) * tilt : -7 * tilt - edge - (k - 9) * 1.4) + (k > 1 ? (R() - .5) * 2 * wob : 0) - Math.max(0, Math.log2(fk / 4000)) * 5 - Math.max(0, Math.log2(230 / fk)) * 5;
    for (const [g, T, c] of [[sh, .17 * sc / Math.sqrt(d), 0], [1 - sh, t * sc / d, .35 * (R() - .3)]]) {
      const w = TAU * fk * 2 ** (c / 1200) / SR, r = 10 ** (-3 / (T * SR)), a = 10 ** (db / 20) * g, c1 = 2 * r * Math.cos(w), c2 = -r * r, N = Math.min(n, T * 1.5 * SR | 0); let y1 = a * Math.sin(ph), y2 = a / r * Math.sin(ph - w);
      for (let i = 0; i < N; i++) { y[i] += y1; const v = c1 * y1 + c2 * y2; y2 = y1; y1 = v; }
    }
  }
  let p = 0, l1 = 0, l2 = 0; for (let i = 0; i < 3000; i++) p = Math.max(p, Math.abs(y[i])); for (let i = 0; i < n; i++) y[i] /= p; for (let i = 0, a = SR * .0035; i < a; i++) y[i] *= (i / a) ** 1.5;
  for (const [x, d, g] of [[172, .05, 1], [305, .04, .8], [540, .025, .5], [1150, .012, .35]]) for (let i = 0, w = TAU * x / SR, l = d * 6 * SR | 0; i < l && i < n; i++) y[i] += Math.sin(w * i) * Math.exp(-i / (d * SR)) * g * knock;
  for (let i = 0; i < SR * .12; i++) { l1 += (R() * 2 - 1 - l1) * .7; l2 += (l1 - l2) * .12; y[i] += (l1 - l2) * Math.exp(-i / (SR * .019)) * nail; }
  for (let i = 0, z = SR * .09 | 0; i < z; i++) y[n - 1 - i] *= i / z;
  return y;
}
// A bamboo flute (shakuhachi), a whole phrase in one breath. N: [start, length, pitch, how] in seconds; how: '~' trembles, '^' comes from below, '-' slides over from the note before
export async function blow(N, seed = 1) {
  const R = rng(seed * 101 + 7), last = N[N.length - 1], n = (last[0] + last[1] + .5) * SR | 0, y = new Float32Array(n), C = 40, st = Math.ceil(n / C) + 2, P = new Float32Array(st), A = new Float32Array(st), B = new Float32Array(st);
  let p = N[0][2] - .45, a = 0, j = 0, br = 0, dr = 0, ar = 0, vp = 0;
  for (let i = 0; i < st; i++) {
    const t = i * C / SR; while (j + 1 < N.length && t >= N[j + 1][0]) { j++; br = N[j][3]?.includes('-') ? .15 : .6; } const [s, d, m, how = ''] = N[j], u = t - s, end = j === N.length - 1, off = end && u > d, up = how.includes('^');
    if (!i) br = 1; p += (m - (up && u < .16 ? 1 : 0) - (off ? .4 : 0) - p) * (off ? .02 : up && u < .3 ? .022 : u < .3 && !j ? .03 : .075); dr += (R() - .5) * .011 - dr * .01; ar += (R() - .5) * .1 - ar * .03;
    vp += (5 + .4 * Math.sin(t * .9)) * C / SR; const v = how.includes('~') ? Math.sin(TAU * vp) * clamp((u - .45) / .9, 0, 1) * clamp((d - u) / .3 + .3, 0, 1) : 0; P[i] = p + v * .14 + dr;
    const sw = d > 1.4 ? .8 + .2 * Math.sin(Math.PI * clamp(u / d, 0, 1)) : .95 - .1 * clamp(u / d, 0, 1), gap = !end && u > d - .05 && !N[j + 1][3]?.includes('-') ? .35 : 1, goal = off || t < s ? 0 : sw * gap * (1 + v * .24 + ar); a += (goal - a) * (goal > a ? .05 : off ? .012 : .05); A[i] = a; br *= .985; B[i] = br;
  }
  let ph = 0, b1 = 0, b2 = 0, d1 = 0, d2 = 0, l = 0, h = 0, fl = 0; const K = [[1, .8, 0], [2, .09, .5], [3, .15, .7], [4, .08, 1], [5, .017, 1.2], [6, .012, 1.4]];
  for (let i = 0; i < n; i++) {
    const q = i / C | 0, z = i / C - q, aa = A[q] + (A[q + 1] - A[q]) * z, bb = B[q] + (B[q + 1] - B[q]) * z, f = hz(P[q] + (P[q + 1] - P[q]) * z), e = R() * 2 - 1; fl += (e - fl) * .004; ph += f * (1 + fl * .09) / SR; if (ph > 1) ph -= 1;
    let s = 0; for (const [k, g, x] of K) s += g * (x ? aa ** x : 1) * Math.sin(TAU * k * ph + k * k);
    const F1 = 2 * Math.sin(Math.PI * Math.min(f * 1.01, 5000) / SR), F2 = 2 * Math.sin(Math.PI * Math.min(f * 2.02, 5000) / SR); b1 += F1 * b2; b2 += F1 * (e - b1 - .26 * b2); d1 += F2 * d2; d2 += F2 * (e - d1 - .32 * d2); l += (e - l) * .45; h += (l - h) * .12;
    y[i] = aa * (s + (b2 * .012 + d2 * .006) * (1 + bb * 1.6) + (l - h) * .038 * (1 + bb * 2.5)); if (i % 24000 === 23999) await rest();
  }
  return y;
}
// a big soft drum, far away
export function drum() { const n = SR * 1.5 | 0, y = new Float32Array(n), R = rng(5); let p = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / SR, f = 66 + 34 * Math.exp(-t / .035); p += f / SR; l += ((R() * 2 - 1) - l) * .05; y[i] = (Math.sin(TAU * p) * Math.exp(-t / .3) + .5 * Math.sin(TAU * p * 1.59 + 1) * Math.exp(-t / .16) + .34 * Math.sin(TAU * p * 2.3 + 2) * Math.exp(-t / .1) + .16 * Math.sin(TAU * p * 3.6) * Math.exp(-t / .05) + l * 2.4 * Math.exp(-t / .02)) * Math.min(1, t / .003) * .6; } return y; }
// the echo of a wooden hall, for the left and the right ear
export function hall(sr, T = 2.1) {
  return [0, 1].map(c => {
    const n = sr * T | 0, y = new Float32Array(n), R = rng(31 + c); let l = 0, h = 0, e = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; l += (R() * 2 - 1 - l) * clamp((.55 * Math.exp(-t / .5) + .06) * 44100 / sr, 0, 1); h += (l - h) * .02; y[i] = (l - h) * Math.exp(-6.9 * t / T) * Math.min(1, t / .012 + .1); }
    for (const [t, g] of [[.011, .5], [.017, .4], [.024, .36], [.031, .3], [.043, .24], [.058, .2]]) y[t * (c ? 1.13 : 1) * sr | 0] += g * (R() > .5 ? 1 : -1) * .8;
    for (let i = 0; i < n; i++) e += y[i] * y[i]; e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) y[i] *= e; return y;
  });
}
// The worker makes the sounds; without one (very old phones) they are made here, a little at a time.
const MAKE = { pluck, blow, drum, hall }, kept = {}; let hand = null, no = 0; const waiting = new Map();
if (typeof document === 'undefined' && typeof postMessage === 'function') self.onmessage = async ({ data: [id, k, a] }) => { const y = await MAKE[k](...a); postMessage([id, y], (Array.isArray(y) ? y : [y]).map(x => x.buffer)); };
function make(k, ...a) {
  if (hand === null) try { hand = new Worker('bgm.js', { type: 'module' }); hand.onmessage = ({ data: [id, y] }) => { waiting.get(id)?.[0](y); waiting.delete(id); }; hand.onerror = e => { e.preventDefault?.(); hand = false; for (const [ok, k, a] of waiting.values()) ok(MAKE[k](...a)); waiting.clear(); }; } catch { hand = false; }
  if (!hand) return rest().then(() => MAKE[k](...a)); return new Promise(ok => { waiting.set(++no, [ok, k, a]); hand.postMessage([no, k, a]); });
}

// ----- the players -----
// A note is [when, who, pitch, how loud, how, length]. Who: 'l' koto tune, 'c' koto accompaniment, 'b' long low strings, 'w' flute (pitch = a whole phrase for blow), 't' drum, 'p' soft chord behind it all (pitch = its notes, how = seconds).
// How, for the strings: '~' trembles, '^' is pressed up from below, 'v' pulled down for a moment, 'u' pressed up afterwards. mute: players that stay silent (for listening to the others).
const LONG = { t: 5, q: .6, tilt: 1.7, wob: 5, nail: .04, knock: .1, max: 5 }, idOf = ([, k, m]) => k === 'w' ? 'w' + JSON.stringify(m) : k === 't' ? 't' : (k === 'b' ? 'b' : 's') + m;
export function band(ac, out, { mute = '', soft, vol = 1 } = {}) {
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; to && g.connect(to); return g; }, all = G(vol, out), low = ac.createBiquadFilter(), dim = ac.createBiquadFilter(), rev = ac.createConvolver(), live = new Set(), ring = new Map(), have = {}; let near = null;
  low.type = 'highpass'; low.frequency.value = 55; low.Q.value = .5; dim.type = 'highshelf'; dim.frequency.value = 2000; dim.gain.value = -9; if (soft) { low.connect(dim); dim.connect(all); } else low.connect(all); rev.normalize = false; rev.connect(G(.5, low));
  const place = (v, pan, wet) => { const i = G(v), p = ac.createStereoPanner ? ac.createStereoPanner() : G(1); if (p.pan) p.pan.value = pan; i.connect(p); p.connect(low); i.connect(G(wet, rev)); return i; };
  const at = { l: place(.95, -.12, .55), c: place(.86, .22, .55), b: place(.7, .02, .35), w: place(.066, -.22, 1.2), p: place(.015, 0, 1), t: place(.4, .05, .7) }, wave = ac.createPeriodicWave(new Float32Array([0, 1, .42, .3, .1, .09, .04, .03, .02]), new Float32Array(9)), c = x => 2 ** (x / 1200);
  const sound = (id, ...a) => (kept[id] ||= make(...a).then(y => { const L = Array.isArray(y) ? y : [y], b = ac.createBuffer(L.length, L[0].length, L.length > 1 ? ac.sampleRate : SR); L.forEach((x, i) => b.getChannelData(i).set(x)); return b; }, e => { delete kept[id]; throw e; }));
  const start = (id, k, t, v, cut) => { const s = ac.createBufferSource(), g = G(v, at[k]); s.buffer = have[id]; if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .3; s.connect(f); f.connect(g); } else s.connect(g); s.start(t); live.add(s); s.onended = () => { live.delete(s); g.disconnect(); }; return { s, g, k }; };
  return {
    stop() { for (const s of live) try { s.stop(); } catch {} live.clear(); all.disconnect(); },
    // everything a note needs, before its time comes
    async need(e) {
      if (!rev.buffer) { const b = await sound('hall' + ac.sampleRate, 'hall', ac.sampleRate); if (!rev.buffer) rev.buffer = b; } const [, k, m] = e, id = idOf(e); if (k === 'p' || mute.includes(k)) return;
      have[id] = await (k === 'w' ? sound(id, 'blow', m, m.length + 3) : k === 't' ? sound(id, 'drum') : k === 'b' ? sound(id, 'pluck', m, LONG) : sound(id, 'pluck', m)); if (k === 'w') delete kept[id];
    },
    play(e) {
      const [t, k, m, v, how = '', len = 1] = e, id = idOf(e); if (mute.includes(k)) return;
      if (k === 'p') {
        const f = ac.createBiquadFilter(), g = G(0, at.p), d = how; f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(1500, t + d * .5); f.frequency.linearRampToValueAtTime(700, t + d + 1.5); f.connect(g);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(2, d * .5)); g.gain.setValueAtTime(v, t + d - .2); g.gain.linearRampToValueAtTime(0, t + d + 1.6);
        for (const n of m) for (const x of [-3.5, 3.5]) { const o = ac.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = hz(n) * c(x); o.connect(f); o.start(t); o.stop(t + d + 1.7); live.add(o); o.onended = () => { live.delete(o); g.disconnect(); }; } return;
      }
      if (k === 'w' || k === 't') { start(id, k, t, v); if (k === 'w') delete have[id]; return; }
      const x = start(id, k, t, v ** 1.5, 1100 + 10000 * v ** 1.35), r = x.s.playbackRate, o = ring.get(k + m); if (soft) { x.g.gain.setValueAtTime(v ** 1.5 * .62, t); x.g.gain.linearRampToValueAtTime(v ** 1.5, t + .025); }   // the flesh of the finger instead of the nail
      if (o) { o.g.gain.setTargetAtTime(0, t, .02); try { o.s.stop(t + .15); } catch {} } ring.set(k + m, x);
      if (k === 'l') { if (near && near.m !== m && Math.abs(near.m - m) < 3) near.x.g.gain.setTargetAtTime(0, t, .1); near = { m, x }; }   // a finger rests on the neighbouring string, so that half steps do not blur
      if (how.includes('^')) { r.setValueAtTime(c(-100), t); r.setValueAtTime(c(-100), t + .06); r.linearRampToValueAtTime(1, t + .15); } else { r.setValueAtTime(c(7 * v), t); r.setTargetAtTime(1, t + .004, .04); }
      if (how.includes('v')) { r.setValueAtTime(1, t + .34); r.linearRampToValueAtTime(c(-55), t + .47); r.linearRampToValueAtTime(1, t + .68); }
      if (how.includes('u')) { const w = t + Math.max(.4, len * .5); r.setValueAtTime(1, w); r.linearRampToValueAtTime(c(100), w + .11); r.setValueAtTime(c(100), w + .5); r.linearRampToValueAtTime(1, w + .66); }
      if (how.includes('~')) r.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => c(Math.sin(i / 47 * TAU * 6) * 17 * Math.min(1, i / 14) * (1 - i / 47))), t + .3, 1.25);
    },
  };
}

// ----- the pieces -----
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, midi = s => PC[s[0]] + (s[1] === 'b' ? -1 : s[1] === '#' ? 1 : 0) + 12 * (+s.at(-1) + 1);
// 'D5~:1.5 r:1 Eb5^:.5' -> [[beat, length, pitch, how], …]
const read = s => { const L = []; let b = 0; for (const x of s.trim().split(/\s+/)) { const [a, d] = x.split(':'), k = a.match(/^([A-G][b#]?\d)(.*)$/); if (k) L.push([b, +d, midi(k[1]), k[2]]); b += +d; } return L; };
const bars = s => s.split('|').map(read);
// chords: the long string, four strings above it, and the notes of the soft chord behind
const CH = { Gm: [[43, 50, 55, 58, 62], [58, 62, 67]], EbM: [[39, 46, 55, 58, 62], [58, 62, 67]], Eb: [[39, 46, 55, 58, 63], [58, 63, 67]], Cm: [[48, 55, 58, 63, 67], [60, 63, 67]], Ds: [[38, 45, 50, 55, 57], [57, 62, 67]], D5: [[38, 45, 50, 57, 62], [57, 62, 69]], F: [[41, 48, 57, 62, 65], [57, 60, 65]],
  G: [[43, 50, 55, 59, 62], [59, 62, 67]], Em: [[40, 47, 55, 59, 64], [59, 64, 67]], C: [[48, 55, 59, 64, 67], [59, 64, 67]], D: [[38, 45, 50, 57, 62], [57, 62, 66]], Am: [[45, 52, 55, 60, 64], [57, 60, 64]], Bm: [[47, 54, 57, 62, 66], [59, 62, 66]] };
const PAT = [[[0, 0], [.5, 1], [1, 2], [1.5, 3], [2.5, 2]], [[0, 0], [1, 1], [1.5, 2], [2, 3], [3, 2]], [[0, 0], [.5, 1], [1, 3], [2.5, 2], [3, 3]]], WAVE = [[0, 0], [.5, 1], [1, 2], [1.5, 3], [2, 4], [2.5, 3], [3, 2], [3.5, 3]], HALF = WAVE.slice(0, 5);
// soft: for the time when somebody is thinking. Nothing stands out: no arcs, high notes quieter still.
function tools(R, bpm, soft) {
  const bar = (ev, o = {}) => ({ beat: 60 / bpm * (o.slow || 1), n: o.n || 4, ev }), acc = (c, pat, v = .42) => pat.map(([b, i]) => [b, i ? 'c' : 'b', CH[c][0][i], i ? v * (.88 + .24 * R()) : v + .16, '', 1]);
  const roll = (M, v, b = 0) => M.map((m, i) => [b, 'c', m, soft ? v * .85 : v, '', 1, i * .05]), pad = (c, n = 4, v = .8) => [0, 'p', CH[c][1], v, n], low = L => L.filter(([b]) => b === 0 || b === 2).map(([b, d, m]) => [b, d, m - 12, '']);
  const mel = (L, v, k = 'l') => L.map(([b, d, m, how]) => [b, k, m, soft ? v * .8 * (1 - Math.max(0, m - 67) * .03) : v * (b % 2 === 0 ? 1.06 : b % 1 ? .86 : .97) * (1 + (m - 70) * .006), how, d]);
  const sing = (A, i, n = 2) => { const L = A.slice(i, i + n).flatMap((x, j) => x.map(([b, d, m, h]) => [b + j * 4, d, m, h.includes('^') ? '^' : ''])); return L.map(([b, d, m, h], j) => [b, j === L.length - 1 ? d - .6 : d, m, (j ? h || (Math.abs(m - L[j - 1][2]) < 6 ? '-' : '') : '^') + (d >= 1.5 ? '~' : '')]); };   // bars of a tune as one breath of the flute
  const pick = (L, i) => mel(L.filter(([b]) => b >= i * 4 && b < i * 4 + 4).map(([b, d, m, h]) => [b - i * 4, d, m, d > 1.4 ? '~' : '']), .6).flatMap(e => e[5] > 1.9 && !soft ? [e, [e[0] + 1.5, 'c', e[2] + 12, .3, '', 1]] : [e]);   // one bar of a flute tune on the koto, with a soft echo above
  const arc = i => soft ? 1 : [.94, .92, .98, .95, 1.06, 1.04, .98, .9][i], drop = L => L.map(([b, d, m, h]) => [b, d, m - 12, h]);
  return { bar, acc, roll, pad, mel, low, sing, pick, arc, drop };
}
// Every verse of a piece is played differently: first the koto sings, then the flute, then the koto an octave lower at the start.
// 「しずかな庭」, a quiet garden. The old koto tuning D–E♭–G–A–B♭.
function* garden(R, turn, soft) {
  const { bar, acc, roll, pad, mel, low, sing, pick, arc, drop } = tools(R, 63, soft), odd = turn % 3 === 1, deep = i => turn % 3 === 2 && i < 4 ? drop : L => L, near = soft ? drop : L => L, don = v => soft ? [] : [[0, 't', 0, v]], w = soft ? .72 : 1;
  const A = bars('D5~:1.5 Eb5:.5 D5:1 Bb4:1 | A4:.5 Bb4:.5 G4~:3 | G4:1 A4:.5 Bb4:.5 D5:1.5 Eb5^:.5 | D5:.5 Bb4:.5 A4v:3 | G5~:1.5 Eb5:.5 D5:1 Bb4:.5 D5:.5 | Eb5:1.5 D5:.5 Bb4:1 A4:.5 G4:.5 | A4u:1.5 Bb4:.5 A4:1 D4:1 | G4~:4'), Ac = ['Gm', 'EbM', 'Cm', 'Ds', 'Gm', 'Eb', 'F', 'Gm'];
  const Bc = ['Eb', 'F', 'Gm', 'D5', 'EbM', 'Cm', 'Ds', 'D5'], B1 = read('Bb4^~:3 A4-:.5 Bb4-:.5 A4~:3 r:1 D5^~:3 Eb5-:.5 D5-:.5 Bb4:1 A4-~:2.6 r:.4'), B2 = read('G4:1 Bb4-:1 D5-~:2 Eb5^:1.5 D5-:.5 Bb4-:1 A4-:1 D5~:5.2');
  const D = bars('Bb4:.25 A4:.25 G4:1 r:1 D4:.5 G4:1 | A4u:3 r:1 | Bb5:.25 A5:.25 G5:1 r:1 D5:.5 Eb5:1 | D5v:3 r:1');
  yield bar([pad('Ds', 8), [0, 'b', 38, .6, '', 1], [0, 'b', 45, .4, '', 1, .06], ...roll([62, 67, 69, 74], .5, .5)]); yield bar(mel(near(read('r:1.5 A5:.25 G5:.25 Eb5:.5 D5v:1.5')), .5));
  yield bar([pad('Gm', 8), [0, 'b', 43, .55, '', 1], ...roll([55, 62, 67, 70], .48, .5)]); yield bar(mel(read('r:1.5 D5:.25 Bb4:.25 A4:.5 G4~:1.5'), .5));
  for (let i = 0; i < 8; i++) yield bar([pad(Ac[i], 4, .7), ...acc(Ac[i], i === 7 ? HALF : odd ? WAVE : PAT[(i + turn) % 3], .42 * arc(i)), ...(odd ? i % 2 ? [] : [[0, 'w', sing(A, i), .85 * w * arc(i)]] : mel(deep(i)(A[i]), .66 * arc(i)))], { slow: i === 7 ? 1.05 : 1 });
  for (let i = 0; i < 8; i++) yield bar([pad(Bc[i]), ...acc(Bc[i], i === 7 ? HALF : WAVE, .4), ...(odd ? pick(i < 4 ? B1 : B2, i % 4) : i === 0 ? [[0, 'w', B1, .85 * w]] : i === 4 ? [[0, 'w', B2, .9 * w]] : []), ...(i % 4 ? [] : don(.35))], { slow: i === 7 ? 1.08 : 1 });
  for (let i = 0; i < 4; i++) yield bar([...(i % 2 ? [] : [pad(i ? 'Gm' : 'Ds', 8, .7), [0, 'b', i ? 43 : 38, .55, '', 1], ...don(.3)]), ...mel(i > 1 ? near(D[i]) : D[i], .62)]);
  yield bar([[0, 'b', 39, .55, '', 1], pad('EbM', 4, .7), [.5, 'c', 58, .4, '', 1], [1, 'c', 62, .4, '', 1], [1.5, 'c', 67, .42, '', 1], ...mel(near(read('r:2 G5:.5 Eb5:.5 D5:1')), .55)]);
  yield bar([[0, 'b', 38, .55, '', 1], pad('D5', 4, .7), ...(soft ? roll([57, 62, 67], .36, 1) : [[.5, 'g', [81, 79, 75, 74, 70, 69, 67, 63, 62], .42, 1.1], [2.5, 'c', 57, .4, '', 1]]), [3, 'c', 62, .36, '', 1]], { slow: 1.06 });
  for (let i = 0; i < 8; i++) yield bar([pad(Ac[i]), ...acc(Ac[i], i === 7 ? HALF : WAVE, .4 * arc(i)), ...mel(A[i], .7 * arc(i)), ...mel(low(A[i]), .42, 'c'), ...(i ? [] : don(.4))], { slow: [1, 1, 1, 1, 1, 1, 1.05, 1.12][i] });
  yield bar([pad('Ds', 8, .7), [0, 'b', 38, .55, '', 1], ...roll([57, 62, 67, 69, 74], .42, .5)], { slow: 1.1 }); yield bar(soft ? [] : [[1, 'l', 81, .35, '~', 2]], { slow: 1.1 }); yield bar([], { n: soft ? 6 : 3 });
}
// 「ひだまり」, a sunny veranda. G–A–B–D–E.
function* veranda(R, turn) {
  const { bar, acc, roll, pad, mel, low, sing, pick, arc, drop } = tools(R, 76), odd = turn % 3 === 1, deep = i => turn % 3 === 2 && i < 4 ? drop : L => L;
  const A = bars('B4:1.5 D5:.5 E5:1 D5:1 | B4~:3 A4:.5 G4:.5 | A4:1.5 B4:.5 D5:1 B4:1 | A4v:3 r:1 | B4:1.5 D5:.5 E5:1 G5:1 | E5:1 D5:1 B4:1.5 A4:.5 | A4:1 B4:.5 A4:.5 G4:1 A4:1 | G4~:4'), Ac = ['G', 'Em', 'C', 'D', 'G', 'Em', 'Am', 'G'];
  const Bc = ['C', 'D', 'Bm', 'Em', 'C', 'D', 'Am', 'G'], B1 = read('E5^~:3 D5-:.5 E5-:.5 D5~:3 A4:1 B4:1.5 A4-:.5 B4-:1 D5-:1 B4~:3.2'), B2 = read('G4:1 A4-:1 B4-:1 D5-:1 E5:1.5 D5-:.5 B4-:1 A4-:1 A4~:3 B4-:.5 A4-:.5 G4-~:3.4');
  const D = bars('G5:.25 E5:.25 D5:1 r:1 B4:.5 D5:1 | E5~:3 r:1 | D5:.25 B4:.25 A4:1 r:1 G4:.5 A4:1 | B4~:3 r:1'), Dc = ['Em', 'C', 'G', 'Bm'];
  yield bar([pad('G', 8), [0, 'b', 43, .55, '', 1], ...roll([62, 67, 69, 74], .48, .5)]); yield bar(mel(read('r:1.5 E5:.25 D5:.25 B4:.5 A4:1.5'), .48)); yield bar([pad('C', 8), [0, 'b', 48, .5, '', 1], ...roll([59, 64, 67, 74], .46, .5)]); yield bar(mel(read('r:1.5 B4:.25 A4:.25 G4:.5 D4~:1.5'), .48));
  for (let i = 0; i < 8; i++) yield bar([pad(Ac[i], 4, .7), ...acc(Ac[i], i === 7 ? HALF : odd ? WAVE : PAT[(i + turn) % 3], .4 * arc(i)), ...(odd ? i % 2 ? [] : [[0, 'w', sing(A, i), .75 * arc(i)]] : mel(deep(i)(A[i]), .62 * arc(i)))]);
  for (let i = 0; i < 8; i++) yield bar([pad(Bc[i]), ...acc(Bc[i], i === 7 ? HALF : WAVE, .38), ...(odd ? pick(i < 4 ? B1 : B2, i % 4) : i === 0 ? [[0, 'w', B1, .8]] : i === 4 ? [[0, 'w', B2, .85]] : [])], { slow: i === 7 ? 1.05 : 1 });
  for (let i = 0; i < 4; i++) yield bar([pad(Dc[i], 4, .7), ...acc(Dc[i], [[0, 0], [1, 2], [2, 3], [3, 4]], .34), ...mel(D[i], .58)]);
  yield bar([pad('Am', 4, .7), ...acc('Am', HALF, .4), ...mel(read('r:2.5 G4:.5 A4:.5 B4:.5'), .5)]); yield bar([pad('D', 4, .7), [0, 'b', 38, .5, '', 1], [.5, 'g', [62, 67, 69, 71, 74, 76, 79, 81], .36, 1.2], [3, 'c', 69, .36, '', 1]], { slow: 1.05 });
  for (let i = 0; i < 8; i++) yield bar([pad(Ac[i]), ...acc(Ac[i], i === 7 ? HALF : WAVE, .38 * arc(i)), ...mel(A[i], .66 * arc(i)), ...mel(low(A[i]), .4, 'c')], { slow: [1, 1, 1, 1, 1, 1, 1.04, 1.1][i] });
  yield bar([pad('C', 4, .7), [0, 'b', 48, .5, '', 1], ...roll([59, 64, 67, 71], .4, .5)], { slow: 1.06 }); yield bar([pad('G', 6, .7), [0, 'b', 43, .5, '', 1], ...roll([55, 62, 67, 69, 74], .4, .5)], { slow: 1.1 }); yield bar([], { n: 3 });
}
// 'board': while somebody is thinking, the garden from far away: a fourth lower, soft, and so quiet that one hears it only when listening for it (the author's wish). 'rest': all other screens, both pieces in turn.
// i: the verse to begin with, so that a second game or a second visit does not start in the same way.
export const TUNES = {
  board: { *play(R, i) { for (; ; i++) yield* garden(R, i, true); }, move: -5, soft: true, vol: .7 },
  rest: { *play(R, i) { for (; ; i++) yield* (i % 2 ? garden : veranda)(R, i >> 1); } },
  garden: { *play(R, i) { for (; ; i++) yield* garden(R, i); } }, veranda: { *play(R, i) { for (; ; i++) yield* veranda(R, i); } },   // one alone, for listening
};

// A piece on its way. step(until) writes the next bars into the timetable of the audio engine, a few seconds ahead, so that a busy screen never makes it stumble.
export function piece(ac, out, tune, { seed = 1, at = ac.currentTime + .3, mute, first = 0 } = {}) {
  for (const id in kept) if (!id.startsWith('hall')) delete kept[id];   // the strings of the piece before are not needed any more
  const { play, move = 0, soft, vol = 1 } = TUNES[tune], P = band(ac, out, { mute, soft, vol }), R = rng(seed * 997), G = play(R, first), log = [], to = (k, m) => k === 'b' && m + move < 38 ? m + move + 12 : m + move; let t = at, busy = false, off = false;
  const go = async () => {
    const { beat, n, ev } = G.next().value, L = [];
    for (const [b, k, m, v, how, len = 1, late = 0] of ev) {
      const u = t + b * beat + late;
      if (k === 'g') m.forEach((q, i) => L.push([u + how * beat * (i / m.length) ** .85, 'c', to('c', q), v * (1 - i / m.length * .35), '', beat]));   // a stroke over many strings
      else if (k === 'w') L.push([u, k, m.map(([a, d, p, h]) => [a * beat, d * beat, to(k, p), h]), v]); else if (k === 'p') L.push([u, k, m.map(q => to(k, q)), v, how * beat]);
      else L.push([u + (R() - .5) * .016 + (k === 'l' ? .008 : 0), k, k === 't' ? m : to(k, m), clamp(v * (.95 + .1 * R()), .05, 1), how, len * beat]);   // nobody plays exactly on time, or twice equally loud
    }
    await Promise.all(L.map(P.need)); if (off) return; const d = Math.max(0, ac.currentTime + .06 - t); t += d + n * beat;   // the sounds came late: everything moves back a little
    for (const e of L.sort((a, b) => a[0] - b[0])) { e[0] = Math.max(e[0] + d, ac.currentTime + .01); P.play(e); log.push(e); } if (log.length > 4000) log.splice(0, 2000);
  };
  return { log, get t() { return t; }, async step(until) { if (busy || off) return; busy = true; try { while (!off && t < until) await go(); } finally { busy = false; } }, stop() { off = true; P.stop(); } };
}
