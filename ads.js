// Advertisements, in the Android version only. The first kind: once after a finished game against 「本気」.
// The Android part shows the real one (IppoHost.adReady / IppoHost.adShow, then it calls window.ippoAdDone). Before the release a sample stands in its place.
import { h, sheet } from './ui.js';
import { CONFIG } from './config.js';
import { S, save } from './store.js';
import { hush } from './music.js';
const host = window.IppoHost, real = typeof host?.adReady === 'function', sample = () => !real && !CONFIG.off && (CONFIG.preview || (!!window.claude && !S.tips?.ad));
export const hasAds = real;
export const adReady = () => { try { return real ? !!host.adReady() : sample(); } catch { return false; } };
export async function adShow() {
  if (real) { hush(true); await new Promise(done => { window.ippoAdDone = done; try { host.adShow(); } catch { done(); } }); window.ippoAdDone = null; hush(false); return; }
  if (!CONFIG.preview) { (S.tips ||= {}).ad = 1; save(true); }
  await sheet({ cls: 'adx', dismiss: false, body: h('div', h('span.tag', '見本'), h('b', 'ここに広告が出ます'), h('p.small', 'Google Playに公開して、広告会社の審査が終わると、本物の広告に変わります。' + (CONFIG.preview ? '' : 'この見本が出るのは、今回だけです。'))), actions: [['とじる', 1, 'pri']] });
}
// The second kind comes only when the player asks for it: one advertisement watched to the end gives one ticket for a review (tickets.js).
// The Android part has IppoHost.rewardReady() and IppoHost.rewardShow(), and calls window.ippoRewardDone(true or false) when it is closed.
export const hasReward = typeof host?.rewardReady === 'function';
export const rewardReady = () => { try { return hasReward ? !!host.rewardReady() : !!CONFIG.preview; } catch { return false; } };
export async function reward() {
  if (hasReward) { hush(true); const ok = await new Promise(done => { window.ippoRewardDone = v => done(v === true || v === 'true'); try { host.rewardShow(); } catch { done(false); } }); window.ippoRewardDone = null; hush(false); return ok; }
  let n = 5, t = 0; const num = h('b.cd', String(n)), v = await sheet({ cls: 'adx', dismiss: false, body: end => { t = setInterval(() => { if (--n > 0) num.textContent = n; else end(1); }, 1000); return h('div', h('span.tag', '見本'), h('b', 'ここに動画の広告が出ます'), h('p.small', 'さいごまで見ると、チケットが1枚もらえます。'), num); }, actions: [['途中でやめる', 0, 'sub']] }); clearInterval(t); return v === 1;
}
