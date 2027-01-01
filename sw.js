// Offline copy of the browser version of 歩み将棋. Not used inside the store apps.
// A new version is fetched quietly: only files that changed are downloaded, and every file is checked against its fingerprint,
// so that an old copy from a server in between is never mixed in. The page decides when to switch (see the script in index.html).
const V = 'ayumi-20270101121930-1dcb32bb43', F = {"./":"4617e86f740a7e76","ads.js":"edda02c8fe10c6cc","analysis.js":"b3ad8942b63dd65e","app.js":"469a37eef5ffcda3","bgm.js":"32e27c9d0d765d4c","board.js":"8aac4c91006e0f12","cards.js":"bf2aef6171846eff","chara.js":"18824a2bd0d0238b","config.js":"727021cce204e636","course.js":"1d68203f1ee48f49","course2.js":"00edf850412f22a6","dojo.js":"9d4f2e5b30544155","edit.js":"398ea853023e01a6","engine.js":"e175fad395a9bdb2","engine.wasm":"bd008ba397aa934a","fonts/head.woff2":"f26bc34bef1e3ca6","fonts/ui-b.woff2":"b493eb242a58c831","fonts/ui-m.woff2":"c660e7449b68d765","game.js":"bf56074c85dd2f74","glyphs.js":"ae9d9a27f278106f","guards.js":"b7f565e97d04f3ea","guide.js":"d22d014bec7947a8","icons/icon-192.png":"baf8076367728c58","icons/icon-512-maskable.png":"b0c93d556c8bc19a","icons/icon-512.png":"12e3c3abe970671c","index.html":"4617e86f740a7e76","kifu.js":"ce35a21b0d43ad0e","learn.js":"7475c58b7b0e08f0","legal.js":"8a18b508296b3aac","lesson.js":"8dba4f8d319e3b09","levels.js":"d478c8664722a85a","licenses/OFL-kaiseitokumin.txt":"6c5445d4febbf6d8","licenses/OFL-zenmarugothic.txt":"2a20cf7ce1909d8e","log.js":"c2dd82ff245ab2b9","manifest.webmanifest":"71847dc49d28ef64","mascot.js":"e78a88059992242a","match.js":"296c1cd3eefaacca","me.js":"7bbf583fe8f95cb4","model.js":"8d49d033aa36c718","models.js":"3de0d1fc76622bde","motif.js":"857e5656dfb90b88","music.js":"52caf05eaac50c6a","net.js":"a1713a59bba953a8","openings.js":"b334732d596c5bd0","patterns.js":"608661ec0435d978","play.js":"0e65c4354c2d6fd3","puzzle.js":"b03372e36e25ef88","puzzles.js":"3957a834b8645297","quiz.js":"46cc7e2114809aff","review.js":"c60323665470db6b","rules.js":"3503d35943023ee9","screens.css":"e77a58c67b6d9f21","share.js":"deb30de156008878","stamps.js":"0f5a25e162b418a2","store.js":"f234b77e4f029058","style.css":"58fc67cda8b8c9e4","support.js":"ae2a4b8b737692d3","sync.js":"59191a425bdb9995","tickets.js":"7c2fa6eedfe15d88","tour.js":"ee5e3b04ec5deae0","tricks.js":"ed410446a255843c","tsume.js":"167961e0bb83ba95","ui.js":"4baa064bf7e4d478","welcome.js":"919c9c58a2823075","words.js":"9390bd211b11ab5f","worker.js":"cc68d783f790db6b","zukan.js":"cf56d67600732f35"};
const print = async b => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b)).subarray(0, 8), x => x.toString(16).padStart(2, '0')).join('');
const good = async (f, r) => !!r && r.ok && await print(await r.clone().arrayBuffer()) === F[f];
async function fill() {
  const have = await caches.keys(); if (have.some(k => k.startsWith('ayumi-') && k > V)) throw new Error('older than the version that is here');   // the name starts with the time it was made
  const mine = await caches.open(V), all = [mine]; for (const k of have) if (k !== V) all.push(await caches.open(k));
  await Promise.all(Object.keys(F).map(async f => {
    for (const c of all) { const r = await c.match(f); if (await good(f, r)) return c === mine || mine.put(f, r); }
    for (const [u, cache] of [[f, 'default'], [f + '?v=' + F[f], 'reload']]) { const r = await fetch(u, { cache }); if (await good(f, r)) return mine.put(f, r); }
    throw new Error('not the file of this version: ' + f);
  }));
}
// The versions up to 31 December 2026 (their stores are called ippo-…) stay on the screen until every window is closed. Right after the start nobody is deep in a game, and games are saved move by move, so here the new version takes over at once.
const early = async () => self.WindowClient && 'navigate' in WindowClient.prototype && (await caches.keys()).some(k => k.startsWith('ippo-'));
self.addEventListener('install', e => { const t = Date.now(); e.waitUntil(fill().then(early).then(x => { if (x && Date.now() - t < 20000) self.skipWaiting(); })); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const was = await early(); for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
  await self.clients.claim();
  if (was) for (const c of await self.clients.matchAll({ type: 'window' })) { const u = new URL(c.url); u.searchParams.set('up', '1'); c.navigate(u.href).catch(() => {}); }
})()));
self.addEventListener('message', e => { if (e.data === 'go') e.waitUntil(self.skipWaiting()); });
const kept = async q => (await caches.open(V)).match(q, { ignoreSearch: true });
self.addEventListener('fetch', e => { const q = e.request; if (q.method === 'GET' && q.url.startsWith(self.registration.scope)) e.respondWith(kept(q).then(r => r || fetch(q))); });
