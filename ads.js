// The only advertisement: once after a finished game against 「本気」, in the Android version, and nowhere else.
// The Android part shows the real one (IppoHost.adReady / IppoHost.adShow, then it calls window.ippoAdDone). Before the release a sample stands in its place.
import { h, sheet } from './ui.js';
import { CONFIG } from './config.js';
import { S, save } from './store.js';
const host = window.IppoHost, real = typeof host?.adReady === 'function', sample = () => !real && !CONFIG.off && (CONFIG.preview || (!!window.claude && !S.tips?.ad));
export const hasAds = real;
export const adReady = () => { try { return real ? !!host.adReady() : sample(); } catch { return false; } };
export async function adShow() {
  if (real) { await new Promise(done => { window.ippoAdDone = done; try { host.adShow(); } catch { done(); } }); window.ippoAdDone = null; return; }
  if (!CONFIG.preview) { (S.tips ||= {}).ad = 1; save(true); }
  await sheet({ cls: 'adx', dismiss: false, body: h('div', h('span.tag', '見本'), h('b', 'ここに広告が出ます'), h('p.small', 'Google Playに公開して、広告会社の審査が終わると、本物の広告に変わります。' + (CONFIG.preview ? '' : 'この見本が出るのは、今回だけです。'))), actions: [['とじる', 1, 'pri']] });
}
