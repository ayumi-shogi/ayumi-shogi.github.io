// 友だち対戦: two people, each on their own phone. The game lives on the small server (server/worker.js) and is saved there after every move,
// so nothing is lost when the app is closed, gets a new version, or has no connection for a while: whoever comes back gets the game as it stands.
import { h, btn, iconBtn, icon, head, rich, sheet, ask, toast, cheer, copy, closeSheets } from './ui.js';
import { S, save, gain } from './store.js';
import { Board } from './board.js';
import { ippo } from './mascot.js';
import { HANDICAPS, fromUsi, toUsi, notation } from './rules.js';
import { Match, V, firstOf } from './match.js';
import { legalLine } from './support.js';
import { line as tline } from './tickets.js';
import { netOn, openAs, CLK } from './play.js';
import { CONFIG } from './config.js';
import { musicPick } from './music.js';
import { go, back } from './app.js';
const J = JSON.stringify, FOE = '友だち', url = id => `${CONFIG.net.replace(/^http/, 'ws').replace(/\/$/, '')}/r/${id}`, linkOf = id => `${CONFIG.site || location.href.split('#')[0]}#vs-${id}`;
const entry = id => (S.net ||= []).find(x => x.id === id), forget = id => { S.net = (S.net || []).filter(x => x.id !== id); save(true); };
// what this phone remembers of a room: the key to its seat, and the game as it was last seen
function keep(m) {
  let e = entry(m.id); if (!e) { e = { id: m.id, key: m.key, seat: m.seat }; S.net = [e, ...S.net.filter(x => !x.res), ...S.net.filter(x => x.res)].slice(0, 9); }
  const { g, side, hc, clk, mv, res, two } = m; Object.assign(e, { g, side, hc, clk, mv, res, two, at: Date.now() }); save(true); return e;
}
// makes a room and gives its number
export const create = o => new Promise((ok, no) => {
  let w = null; const end = (f, v) => { clearTimeout(t); if (w) { w.onopen = w.onclose = w.onerror = w.onmessage = null; try { w.close(); } catch {} } f(v); }, t = setTimeout(() => end(no, 'off'), 12000);
  try { w = new WebSocket(url('new')); } catch { end(no, 'off'); return; } w.onopen = () => w.send(J({ t: 'new', v: V, side: o.side, hc: o.hc, clk: o.clk })); w.onclose = w.onerror = () => end(no, 'off');
  w.onmessage = e => { let m = {}; try { m = JSON.parse(e.data); } catch {} if (m.t === 's' && m.key) { keep(m); end(ok, m.id); } else end(no, m.c || 'off'); };
});

// The line to the server. It comes back by itself, and it notices when the phone still believes in a connection that is long gone.
class Link {
  constructor(id, hello, on) {
    this.id = id; this.hello = hello; this.on = on; this.ws = null; this.n = 0; this.t = 0; this.heard = 0; this.asked = 0; this.last = 0; this.dead = false;
    this.wake = () => { if (document.hidden || this.dead) return; if (!this.ws) { this.n = 0; this.open(); } else if (this.ws.readyState === 1) { this.asked = Date.now() - 3000; this.raw('p'); } };
    addEventListener('online', this.wake); addEventListener('pageshow', this.wake); document.addEventListener('visibilitychange', this.wake); this.beat = setInterval(() => this.check(), 1000); this.open();
  }
  open() {
    clearTimeout(this.t); if (this.dead || this.ws) return; let w; try { w = this.ws = new WebSocket(url(this.id)); } catch { this.later(); return; } this.heard = this.last = Date.now(); this.asked = 0;
    w.onopen = () => { if (w === this.ws) this.raw(J(this.hello())); };
    w.onmessage = e => { if (w !== this.ws) return; this.heard = Date.now(); this.asked = 0; if (e.data === 'q') return; this.n = 0; let m; try { m = JSON.parse(e.data); } catch { return; } this.on(m); };
    w.onclose = e => { if (w !== this.ws) return; this.ws = null; if (this.dead) return; if (e.code === 4001) { this.close(); this.on({ t: 'err', c: 'other' }); return; } this.on({ t: 'off' }); this.later(); };
  }
  later() { this.t = setTimeout(() => this.open(), [300, 900, 2000, 4000, 8000, 15000][Math.min(this.n++, 5)] * (.8 + Math.random() * .4)); }
  check() { const w = this.ws, now = Date.now(); if (!w) return; if (w.readyState !== 1) { if (now - this.heard > 9000) this.cut(); } else if (this.asked) { if (now - this.asked > 6000) this.cut(); } else if (now - this.last > 20000) { this.asked = this.last = now; this.raw('p'); } }
  cut() { const w = this.ws; this.ws = null; try { w.close(); } catch {} this.on({ t: 'off' }); this.later(); }
  raw(t) { try { this.ws.send(t); return true; } catch { return false; } }
  send(m) { return this.ws?.readyState === 1 && this.raw(J(m)); }
  close() { this.dead = true; clearTimeout(this.t); clearInterval(this.beat); removeEventListener('online', this.wake); removeEventListener('pageshow', this.wake); document.removeEventListener('visibilitychange', this.wake); const w = this.ws; this.ws = null; try { w?.close(); } catch {} }
}

const WHY = {
  gone: ['この対局は、もうありません', '招待をやめたか、リンクの期限が切れたみたい。新しいリンクで、もう一度さそってみよう。'], full: ['もう2人そろっています', '前に参加した人は、そのときと同じアプリ（LINEなど）からひらくと、続きができるよ。はじめての人は、新しいリンクを送ってもらってね。'],
  other: ['ほかの画面でひらいています', 'この対局は、いま別の画面で続いているよ。'], old: ['新しい版にすると指せるよ', 'アプリが少し古いみたい。下のボタンで、新しい版に変えてね。対局は消えないよ。'], server: ['いま、準備中です', '対戦のサーバーを新しくしているところ。少し待ってから、もう一度ひらいてね。'],
};
const facts = m => { const first = m.side === firstOf(m.hc), hc = HANDICAPS.find(x => x.id === m.hc); return h('dl.vsf', [['あなた', m.hc !== 'none' ? (first ? '先に指す' : 'あとから指す') : `${m.side ? '後手' : '先手'}（${first ? '先に指す' : 'あとから指す'}）`], ['持ち時間', (CLK.find(x => x[0] === m.clk) || CLK[0])[1]], m.hc !== 'none' && ['ハンデ', `${hc.name}（${m.side ? 'あなた' : FOE}の駒を減らす）`]].filter(Boolean).map(([a, b]) => h('div', h('dt', a), h('dd', b)))); };

const marks = f => h('button', { type: 'button', class: 'tog' + (S.set.koma === 'guide' ? ' on' : ''), role: 'switch', 'aria-checked': String(S.set.koma === 'guide'), onclick: e => { const y = S.set.koma !== 'guide'; S.set.koma = y ? 'guide' : 'ichi'; save(); e.currentTarget.classList.toggle('on', y); e.currentTarget.setAttribute('aria-checked', String(y)); f?.(); } }, h('span', '駒に、動き方の印をつける', h('small', '駒の動かし方がわからないときに')), h('i'));

export function render(root, id) {
  if (!netOn() || !/^[2-9a-z]{10}$/.test(id)) { back(S.start ? 'play' : 'welcome'); return; }
  // M: the last word of the server. G: the game as it stands on the screen. L: all moves known so far (the last one may still be on its way: pend).
  let alive = true, mode = '', E = entry(id), M = null, G = null, L = [], bd = null, text = [], busy = false, pend = null, chain = Promise.resolve(), left = null, since = 0, off = false, away = false, offT = 0, awayT = 0, shut = null, lock = null, told = 0;
  const note = h('div.vsn', { role: 'status', hidden: true }), msg = h('div.msg', { 'aria-live': 'polite' }), tools = h('div.tools'), clock = h('span.clk'), leave = () => back(S.start ? 'play' : 'welcome'), who = s => s === M.side ? 'あなた' : FOE;
  const link = new Link(id, () => E ? { t: 'hi', v: V, key: E.key } : { t: 'look', v: V }, on), tick = setInterval(times, 200), look = setInterval(() => { if (mode === 'game' && !M.res && !document.hidden && M.on[1 - M.seat]) link.send({ t: 'near' }); }, 30000), later = f => { chain = chain.then(() => alive && f()).catch(e => console.error(e)); };
  const send = m => link.send({ g: M?.g, ...m }) || (toast('いまは電波がないみたい。つながってから、もう一度押してね'), false);
  root.append(head('友だち対戦', leave), h('div.vsw', h('i'), h('i'), h('i')), note);

  function on(m) {
    if (!alive) return; if (m.t !== 'off') { clearTimeout(offT); if (off) { off = false; notes(); } }
    if (m.t === 'off') { clearTimeout(offT); offT = setTimeout(() => { off = true; notes(); }, mode ? 1500 : 2500); return; }
    if (m.t === 'err') { link.close(); if (m.c === 'gone') forget(id); return stop(m.c); } if (m.t === 'look') return m.full ? (link.close(), stop('full')) : invite(m); if (m.t === 's') return state(m); if (!M) return;
    if (m.t === 'on') { M.on = m.on; near(); } if (m.g !== undefined && m.g !== M.g) return link.send({ t: 'sync' }); if (m.t === 'mv') came(m); if (m.t === 'ask') asked(m);
    if (m.t === 'again') { M.again = m.again; if (m.again[1 - M.seat] && !m.again[M.seat]) toast('友だちが「もう一局」と言っているよ'); draw(true); }
  }
  // the whole game arrives: at the start, after every new connection, and at the end
  function state(m) {
    const was = M; M = m; E = keep(m); time(m); near(); if (!m.two) return waiting(); if (mode !== 'game' || was.g !== m.g) return table(was && was.two && was.g !== m.g ? 'again' : was && !was.two ? 'came' : '');
    const mv = m.mv, upTo = n => L.slice(0, n).every((u, i) => u === mv[i]); shut?.();
    if (pend && mv.length === pend.n && upTo(pend.n) && !m.res) { link.send({ t: 'mv', ...pend }); return; }   // my move had not arrived: once more
    const more = mv.length >= L.length && upTo(L.length); pend = null; delete E.pend; L = mv.slice(); later(more ? step : rebuild); if (m.ask) asked(m); if (m.back !== undefined) later(() => toast('1手前にもどったよ')); if (m.res) later(finish);
  }
  function came(m) {
    time(m); shut?.(); M.ask = null; if (m.n > L.length || (m.n < L.length && L[m.n] !== m.u)) return link.send({ t: 'sync' });
    if (m.n === L.length) { L.push(m.u); later(step); } else if (pend && pend.n === m.n) { pend = null; delete E.pend; draw(true); } E.mv = L.slice(0, m.n + 1); E.at = Date.now(); save();
  }

  // ----- before the game -----
  function page(...k) { mode = 'page'; bd?.destroy(); bd = null; root.parentElement.className = 's-vs'; root.replaceChildren(...k, note); root.parentElement.scrollTop = 0; }
  function invite(m) {
    const fresh = !S.start;
    page(head('対局のさそい', leave), h('div.say', ippo('joy'), h('div.bub', rich('友だちから、**将棋のさそい**が来ているよ！ 名前も登録もいらない。すぐに指せるよ。'))), h('div.card', facts(m), fresh && marks()), h('p.small.sub.vsr', '王手に気づかないと、玉を取られて負けになります。'), btn('対局する', e => { if (link.send({ t: 'join', v: V })) e.currentTarget.disabled = true; else toast('いまは電波がないみたい。少し待ってね'); }, 'pri w', 'play'), fresh && legalLine('「対局する」を押すと、'));
  }
  function waiting() {
    if (mode === 'page' && root.querySelector('.vsl')) return; const u = linkOf(id), t = '将棋しよう！ このリンクをひらくと、すぐに対局できるよ（登録なし・無料）';
    const give = async () => { try { if (window.IppoHost?.share?.(`${t}\n${u}`)) return; } catch {} if (navigator.share) try { await navigator.share({ text: t, url: u }); return; } catch (e) { if (e.name === 'AbortError') return; } copy(`${t}\n${u}`); };
    page(head('友だちをさそう', leave), h('div.say', ippo('joy'), h('div.bub', rich('このリンクを、**友だちに送ってね**。友だちがひらくと、対局がはじまるよ。'))), h('div.card.vsl', h('p.vsu', u.replace(/^https?:\/\//, '')), btn('リンクを送る', give, 'pri w', 'share'), btn('リンクをコピー', () => copy(u), 'w', 'copy')),
      h('div.card.ctr', h('div.vsw', h('i'), h('i'), h('i')), h('b', '友だちを待っています'), h('p.small.sub', 'この画面をとじても大丈夫。「対局」の画面から、もどれます。リンクは3日間使えます。')), h('div.card', facts(M)),
      h('button.lnk.vsq', { type: 'button', onclick: async () => { if (await ask('招待をやめる？', '送ったリンクは、使えなくなります。', 'やめる', 'もどる', 'red') && link.send({ t: 'quit' })) { link.close(); forget(id); leave(); } } }, '招待をやめる'));
  }
  function stop(c) {
    const [t, d] = WHY[c] || WHY.gone; closeSheets(); clearTimeout(offT); off = away = false; notes(); page(head('友だち対戦', leave), h('div.say.mt', ippo('think'), h('div.bub', h('b', t), h('br'), d)),
      c === 'other' ? btn('この画面で続ける', () => go('vs-' + id), 'pri w') : c === 'old' ? btn('新しい版にする', async () => { if (await window.ippoCheck?.() !== 'new') location.reload(); }, 'pri w') : c === 'server' ? btn('もう一度ひらく', () => go('vs-' + id), 'pri w') : btn('友だちをさそう', () => { openAs('net'); leave(); }, 'pri w', 'people'));
  }

  // ----- the game -----
  function table(kind) {
    closeSheets(); mode = 'game'; root.parentElement.className = `s-game s-vs foe${1 - M.side}`; bd?.destroy(); chain = Promise.resolve(); busy = false; pend = null; L = M.mv.slice(); const p = E.pend; if (p && p.g === M.g && p.n === L.length && !M.res && new Match(M.hc, L).find(p.u)) { pend = p; L.push(p.u); link.send({ t: 'mv', ...p }); } else delete E.pend;
    bd = new Board({ flip: M.side === 1, loose: true, names: [0, 1].map(who), can: s => !busy && !pend && !M.res && s === M.side && L.length === G.list.length, onMove: mine });
    root.replaceChildren(h('header.top.gt', iconBtn('back', 'もどる', leave), h('div.gr', h('h1', '友だち対戦', M.hc !== 'none' && h('span.tag', HANDICAPS.find(x => x.id === M.hc).name)), msg), iconBtn('gear', '棋譜と設定', menu)), bd.el, h('div.side', note, tools)); root.parentElement.scrollTop = 0;
    rebuild(); awake(); if (kind === 'came') toast('友だちが来たよ！ 対局開始'); if (kind === 'again') toast(M.hc === 'none' ? '先手と後手を入れかえて、もう一局！' : 'もう一局！'); if (M.ask) asked({ ask: M.ask }); if (M.res) finish();
  }
  const lastTo = () => G.list.length ? fromUsi(G.list.at(-1)).to : null, put = u => { const st = G.st, prev = lastTo(), m = G.add(u); if (m) text.push(notation(st, m, prev)); return m; };
  function rebuild() { G = new Match(M.hc); text = []; for (const u of L) if (!put(u)) break; if (G.list.length < L.length) L = G.list.slice(); bd.stop(); draw(); }
  async function step() {   // shows what has come since, one move after the other; a long absence is caught up in one go
    if (L.length - G.list.length > 2) { while (G.list.length < L.length - 1) if (!put(L[G.list.length])) break; bd.stop(); draw(); }
    while (alive && mode === 'game' && G.list.length < L.length) { busy = true; const m = put(L[G.list.length]); if (!m) { busy = false; L = G.list.slice(); link.send({ t: 'sync' }); return; } draw(true); await bd.play(m, G.st); busy = false; } if (alive && mode === 'game') draw();
  }
  function mine(m) { const u = toUsi(m), n = L.length, now = Date.now(); if (left && since) { left[M.side] = Math.max(0, left[M.side] - (now - since)); since = now; } pend = E.pend = { g: M.g, n, u }; L.push(u); save(true); link.send({ t: 'mv', ...pend }); later(step); }
  function draw(anim) {
    if (mode !== 'game') return; const st = G.st, my = st.turn === M.side, over = M.res && G.list.length >= L.length, chk = G.chk.at(-1) && S.set.check && !over, l = G.list.length ? fromUsi(G.list.at(-1)) : null, a = M.again || [0, 0], me = M.seat, wait = M.ask && M.ask.seat === me;
    if (!anim) bd.show(st, l ? (l.drop ? [l.to] : [l.from, l.to]) : []); msg.className = 'msg' + (chk ? ' chk' : ''); msg.replaceChildren(...(over ? [h('b', words(M.res))] : [h('b', `${my ? 'あなた' : FOE}の番`), left ? clock : h('span', `${G.list.length + 1}手目`), chk && h('em', '王手！')].filter(Boolean))); times();
    const T = (ic, t, f, o, c = '') => h('button', { type: 'button', onclick: f, disabled: !!o, class: c }, icon(ic), t);
    tools.replaceChildren(...(over ? [T('redo', a[me] ? '返事を待ち中' : 'もう一局', again, a[me], a[1 - me] && !a[me] ? 'hot' : ''), L.length >= 4 && T('log', '振り返り', () => go(`review-${id}-${M.g}`)), T('flip', '反転', flip), T('close', '終わる', () => { forget(id); leave(); })] : [!M.clk && T('undo', wait ? '返事を待ち中' : '待った', undo, wait || pend || L.length < (my ? 2 : 1)), T('flip', '反転', flip), T('flag', '参りました', resign)]).filter(Boolean));
  }
  const words = r => r.k === 'king' ? `${who(r.w)}が王を取った！` : r.k === 'resign' ? `${who(1 - r.w)}が「参りました」` : r.k === 'time' ? `時間切れで、${who(1 - r.w)}の負け` : r.k === 'perp' ? `連続王手の千日手で、${who(1 - r.w)}の反則負け` : r.k === 'rep' ? '千日手で引き分け' : '500手で引き分け';
  function flip() { bd.setFlip(!bd.o.flip); }
  // the clock: the server keeps the time, the screen only shows it
  function time(m) { left = m.left ? m.left.slice() : null; since = m.run && !m.res ? Date.now() : 0; }
  function times() { if (!left || mode !== 'game' || !G) return; const per = /s$/.test(M.clk), t = (firstOf(M.hc) + L.length) % 2, f = x => { const n = Math.ceil(x / 1000); return per ? `${n}秒` : `${n / 60 | 0}:${String(n % 60).padStart(2, '0')}`; }; clock.replaceChildren(...[0, 1].map(s => { const x = Math.max(0, left[s] - (since && s === t ? Date.now() - since : 0)); return h('b', { class: (s === t && !M.res ? 'on' : '') + (x < (per ? 10000 : 30000) ? ' low' : '') }, h('i', { class: 'mk' + (s ? ' w' : '') }), f(x)); })); }
  // whether the other one is there, and whether we are
  function near() { clearTimeout(awayT); if (M.two && !M.on[1 - M.seat]) awayT = setTimeout(() => { away = true; notes(); }, 3000); else if (away) { away = false; notes(); } }
  function notes() { root.parentElement.classList.toggle('alone', off || away); const t = off ? (mode === 'game' && !M.res ? 'つなぎ直しているよ…　対局は消えないから、大丈夫。' : 'つなぎ直しているよ…') : away && mode === 'game' && !M.res ? '友だちは、いま画面をはなれているよ。' : ''; note.hidden = !t; note.className = 'vsn' + (off ? ' off' : ''); note.textContent = t; }
  async function awake() { try { if (!M.res && !lock && navigator.wakeLock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!alive) lock.release(); } } catch { lock = null; } }
  const seen = () => { if (!document.hidden && mode === 'game') awake(); }; document.addEventListener('visibilitychange', seen);

  // ----- what can be asked for -----
  async function undo() { const n = L.length, g = M.g; if (await ask('待ったをお願いする？', '友だちが「いいよ」と言ったら、あなたが指す前にもどります。', 'お願いする', 'やめる') && alive && L.length === n && M.g === g && send({ t: 'ask', n })) toast('お願いしたよ。返事を待ってね'); }
  function asked(m) {
    M.ask = m.ask; draw(true); shut?.(); if (!m.ask) { if (m.no === M.seat) toast('「だめ」だって。このまま続けよう'); return; } if (m.ask.seat === M.seat) return;
    let mine = false; sheet({ title: '「待った」のお願い', dismiss: false, body: end => { shut = () => { shut = null; if (!mine) end(); }; return h('p', '友だちが、いまの手をやり直したいと言っているよ。'); }, actions: [['だめ', 'no', 'sub'], ['いいよ', 'yes', 'pri']] }).then(v => { mine = true; shut = null; if (v && alive) send({ t: v }); });
  }
  async function resign() { if (await ask('参りました？', 'この対局は、あなたの負けになります。', '参りました', 'まだ指す', 'red') && alive && !M.res) send({ t: 'resign' }); }
  function again() { if (!M.again[M.seat] && send({ t: 'again' })) { M.again = M.again.slice(); M.again[M.seat] = 1; draw(true); if (!M.again[1 - M.seat]) toast('友だちの返事を待っているよ'); } }
  function menu() { sheet({ title: '棋譜と設定', body: h('div', h('div.fld.bgm', h('h3', 'BGM'), musicPick()), facts(M), marks(() => { if (!busy) draw(); }), h('div.kf', h('h3', '棋譜'), h('p.small', text.length ? text.map((t, i) => `${i + 1}.${t}`).join('　') : 'まだ指していません'))), actions: [['とじる', 0, 'pri']] }); }
  function finish() {
    const r = M.res, win = r.w < 0 ? 0 : r.w === M.side ? 1 : -1, gid = `${id}-${M.g}`, many = L.length >= 10, news = E.done !== M.g; lock?.release(); draw(); notes(); if (!news || told === M.g) return; told = M.g;
    if (L.length && !S.games.some(x => x.id === gid)) { S.games.unshift({ id: gid, at: Date.now(), mode: 'net', hc: M.hc, human: M.side, names: [0, 1].map(who), moves: L.slice(), win, w: r.w, end: words(r) }); if (S.games.length > 200) S.games.length = 200; if (L.length >= 16) gain(win === 1 ? 25 : 12, 'g'); } E.done = M.g; save(true); if (win === 1) cheer();
    const w = M.won, sum = w[0] + w[1] + w[2] > 1 && `ここまで：あなた ${w[M.seat]}勝、友だち ${w[1 - M.seat]}勝${w[2] ? `、引き分け ${w[2]}` : ''}`;
    sheet({ title: win === 1 ? 'あなたの勝ち！' : win ? '負けちゃった…' : '引き分け', wide: true, body: h('div', h('div.say', ippo(win < 0 ? 'oops' : 'joy', win === 1), h('div.bub', rich(`${words(r)}${words(r).endsWith('！') ? ' ' : '。'}${L.length}手の対局でした。\n${win === 1 ? 'すばらしい！ この調子でいこう。' : win ? '負けた対局は宝物。どこで差がついたか、あとで見てみよう。' : 'いい勝負だったね！'}`))), sum && h('p.ctr', sum), many && h('p.sub.small', '「振り返り」では、大事な場面を選んで、もっと良い手と理由を説明するよ。', tline())),
      actions: [['もう一局', 'a', 'pri'], ...(many ? [['振り返りを見る', 'r', 'sub']] : []), ['盤を見る', 0, 'sub']] }).then(v => { if (!alive || M.g !== told) return; if (v === 'a') again(); if (v === 'r') go('review-' + gid); });
  }
  // opened again: the game as it was last seen is there at once, even without a connection
  if (E?.two) { M = { ...E, on: [true, true], again: [0, 0], won: [0, 0, 0], left: null, run: false, ask: null }; table(''); }
  return () => { alive = false; link.close(); clearInterval(tick); clearInterval(look); clearTimeout(offT); clearTimeout(awayT); document.removeEventListener('visibilitychange', seen); lock?.release(); bd?.destroy(); };
}
