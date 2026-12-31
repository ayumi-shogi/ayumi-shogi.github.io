// "振り返りチケット": in the Android version, letting the AI go through a whole game costs one ticket. Two a day are free, and each advertisement
// watched to the end gives one more. A game that was reviewed once stays open for good. Everything else in the app is free of charge.
// The browser version and the one inside Claude have no tickets. Until the real advertisements are in (first update after the release), the
// Android version only says that they will come, and reviews are free without limit.
import { h, btn, icon, rich, toast, today } from './ui.js';
import { S, save } from './store.js';
import { CONFIG } from './config.js';
import { hasAds, hasReward, reward, rewardReady } from './ads.js';
const store = !!(window.IppoHost || window.Capacitor);
export const FREE = 2, mode = !store || CONFIG.off ? 'free' : hasReward || CONFIG.preview ? 'on' : 'soon';
const T = () => { const t = S.tk ||= { d: '', n: 0, x: 0 }, d = today(); if (t.d !== d) { t.d = d; t.n = 0; } return t; };   // d: day, n: free ones used that day, x: earned ones (they do not expire)
export const left = () => { const t = T(); return Math.max(0, FREE - t.n) + t.x; };
const use = () => { const t = T(); if (t.n < FREE) t.n++; else if (t.x > 0) t.x--; else return false; save(true); return true; }, earn = () => { T().x++; save(true); };
export const line = () => mode === 'on' && `振り返りチケットは、あと${left()}枚。`;
// stands above the board until a ticket was used for this game
export const pay = (bar, out, alive) => new Promise(done => {
  const start = () => { if (!use()) return draw(); bar.classList.remove('tk'); out.replaceChildren(); done(); };
  async function watch() { if (!rewardReady()) return toast('いまは、見られる広告がないみたい。少し待ってから、ためしてね'); const ok = await reward(); if (!alive()) return; if (!ok) return toast('さいごまで見ると、チケットがもらえるよ'); earn(); draw(); toast('チケットを1枚もらったよ！'); }
  function draw() {
    const n = left(); bar.classList.add('tk');
    bar.replaceChildren(h('div.tkh', icon('ticket'), h('b', '振り返りチケット'), h('span', { 'aria-label': `あと${n}枚` }, 'あと', h('b', n), '枚')), ...(n ? [btn('AIに見直してもらう（1枚使う）', start, 'red w')] : [h('p.small', `今日の無料分は、使いきったよ。あした、また${FREE}枚もらえます。`), btn('広告を1本見て、1枚もらう', watch, 'gold w', 'video')]));
    out.replaceChildren(h('div.card', h('h3', 'チケットのしくみ'), h('ul.note', rich(`1日**${FREE}枚**まで無料。毎日0時に、${FREE}枚にもどります。`, 'li'), rich('広告を1本、さいごまで見ると、**1枚**ふえます。もらった分は、次の日も使えます。', 'li'), rich('一度見直した対局は、**何度ひらいても無料**です。', 'li')), h('p.small.sub', '棋譜を並べるだけなら、チケットはいりません。レッスン・問題・対局は、いつでも無料です。')));
  }
  draw();
});
export const soonNote = () => mode === 'soon' && h('p.sub.small.ctr.mt', `いまは準備期間なので、振り返りは使い放題です。このあとの更新で、1日${FREE}枚のチケット制に変わります（広告を見ると、1枚ふえます）。`);
// "料金について" on the page about the app
export const priceCard = () => !CONFIG.off && h('div.card.prc', h('h3', '料金について'), ...(!store ? [h('p', rich('ブラウザ版は、**ぜんぶ無料**です。広告もありません。'))] : [
  h('p', rich(mode === 'on' ? '**基本無料**です。たくさん振り返りたいときだけ、広告を見てチケットをもらいます。' : '**基本無料**です。いまは準備期間なので、すべての機能を無料で使えます。広告もありません。')),
  h('dl', h('dt', '無料'), h('dd', 'レッスン、問題、AIとの対局、練習モードの解説、二人対戦、図鑑など'), h('dt', mode === 'on' ? `1日${FREE}回まで無料` : 'これから変わるところ'), h('dd', mode === 'on' ? '対局の振り返り。1回にチケットを1枚使います。広告を1本見ると、1枚ふえます' : `対局の振り返りが、1日${FREE}枚のチケット制になります。広告を1本見ると、1枚ふえます`), (hasAds || mode === 'on') && [h('dt', '広告が出るところ'), h('dd', '最強のAI「本気」との対局が終わったあとに1回と、チケットをもらうとき')])]));
