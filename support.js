// "開発を応援する": what people can do for the maker. Nothing is sold and nothing is unlocked by it. Also the call for testers of the Android version, and the terms.
import { h, add, btn, icon, head, rich, copy, toast, sheet } from './ui.js';
import { ippo } from './mascot.js';
import { CONFIG } from './config.js';
import { terms, privacy, DATE, PDATE } from './legal.js';
import { hasAds } from './ads.js';
import { go, back } from './app.js';
const store = !!(window.IppoHost || window.Capacitor), claude = !!window.claude, out = !claude && !CONFIG.preview;   // out: this copy is one that people get, so the pages outside exist
export const hasStats = !!CONFIG.stats && !store && !claude && !CONFIG.off, hasCount = hasStats && !!CONFIG.count;   // only the browser version counts how often it is opened, and what is used (app/site/stats.js, put in by tools/web.sh)
const PLAY = 'https://play.google.com/store/apps/details?id=' + CONFIG.id, money = store ? CONFIG.storeSupport : CONFIG.support, name = store ? CONFIG.storeSupportName : CONFIG.supportName, hint = store ? '' : CONFIG.supportHint || '', here = store ? PLAY : CONFIG.site || location.href.split('#')[0];
export const supportCard = () => !CONFIG.off && h('button.card.spc', { type: 'button', onclick: () => go('support') }, ippo('joy'), h('span', h('b', '開発を応援する'), h('small', store ? '気に入ったら、応援してくれるとうれしいです' : 'ぜんぶ無料で遊べます。気に入ったら、応援してね')), icon('next'));
export const testerCard = () => !store && CONFIG.testers && !/iPhone|iPad/.test(navigator.userAgent) && h('button.card.spc', { type: 'button', onclick: () => go('testers') }, ippo('think'), h('span', h('b', 'Android版のテスターを募集中'), h('small', '14日間、ためしてくれる人をさがしています')), icon('next'));
const soon = () => toast('アプリを公開したら、使えるようになるよ'), link = (href, label, cls, ic, live = out || href.startsWith('mailto:')) => live ? h('a.btn', { class: cls, href, ...(href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' }) }, ic && icon(ic), h('span', label)) : btn(label, soon, cls, ic);
const mailTo = (to, sub) => `mailto:${to}?subject=${encodeURIComponent(sub)}`;
async function tell() { if (!out && !(claude && !store && CONFIG.site)) return soon(); const t = `${store ? 'はじめての人のための' : '無料の'}将棋アプリ「歩み将棋」。駒の動かし方から、AIとの対局、詰将棋まで、一歩ずつ強くなれるよ。\n${here}`; try { if (window.IppoHost?.share?.(t)) return; } catch {} if (navigator.share) try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === 'AbortError') return; } copy(t); }
export function render(root, arg, page) {
  if (CONFIG.off || (page === 'testers' && !CONFIG.testers)) return back('me');   // an old link: nothing to show here
  if (page === 'testers') return testers(root);
  const pay = money || (claude && !store);
  add(root, [head('開発を応援する', () => back('me')), h('div.say', ippo('joy', true), h('div.bub', rich(store ? '「歩み将棋」を遊んでくれて、ありがとう！\n気に入ってくれたら、応援してくれるとうれしいな。' : 'ブラウザ版の「歩み将棋」は、**ぜんぶ無料**で遊べるよ。\n気に入ってくれたら、応援してくれるとうれしいな！'))),
    pay && h('div.card.sup', h('h3', 'お金で応援する'), h('ul.note', rich('金額は自由。**1回だけでもOK**。', 'li'), rich('応援しても、しなくても、**使える機能はまったく同じ**。', 'li'), rich('18歳未満の人は、**おうちの人に相談**してからにしてね。', 'li')),
      money ? link(money, '応援ページをひらく', 'red w', 'heart', !CONFIG.preview) : h('button.btn.red.w', { type: 'button', disabled: true }, icon('heart'), h('span', '応援ページをひらく')),
      h('p.small.sub', money ? `ブラウザで「${name}」のページがひらきます。${hint}支払いはそのページの中で行うので、カードの情報などが、このアプリに入ることはありません。` : '準備中です。応援ページができたら、押せるようになります。')),
    h('div.card.frs', h('h3', pay ? 'お金のかからない応援' : 'こんな応援がうれしいです'), store && link(PLAY, 'Google Playで評価する', 'w', 'star'), btn('友だちにすすめる', tell, 'w', 'people'), CONFIG.mail && link(mailTo(CONFIG.mail, '「歩み将棋」の感想'), '感想を送る', 'w', 'ask'), !store && CONFIG.play && link(CONFIG.play, 'Android版をひらく', 'w', 'play'))]);
}
// The 12 testers Google asks for before a new developer may publish.
function testers(root) {
  const step = (n, t, d, b) => h('li', h('i', n), h('div', h('b', t), h('p.small.sub', d), b));
  add(root, [head('テスター募集', () => back('me')), h('div.say', ippo('think'), h('div.bub', rich('Android版を出すには、**12人以上に14日間**ためしてもらう決まりがあるんだ。手つだってくれるとうれしいな！'))),
    h('div.card', h('h3', '参加のしかた'), h('ol.stps', step(1, 'グループに入る', 'Google Playで使っているアカウントで入ってね。', link(CONFIG.testers, 'グループをひらく', 's', 'people')), step(2, 'テスターになる', 'ひらいたページで「テスターになる」を押してね。', link('https://play.google.com/apps/testing/' + CONFIG.id, '参加ページをひらく', 's', 'check')), step(3, 'アプリを入れる', 'Google Playから、ふつうのアプリと同じように入れられるよ。', link(PLAY, 'Google Playをひらく', 's', 'play')), step(4, '14日間、ときどき遊ぶ', 'そのあいだは、アプリを消したり、テスターをやめたりしないでね。気づいたことを教えてくれると、すごく助かるよ。', CONFIG.mail && link(mailTo(CONFIG.mail, '「歩み将棋」テスターの感想'), '感想を送る', 's', 'ask')))),
    h('p.small.sub', 'グループに入ると、あなたのメールアドレスが作者に見えます。テストの連絡のほかには使いません。')]);
}
// Terms and privacy, readable inside the app.
export function legal(which) {
  const o = { mail: CONFIG.mail, ads: hasAds, net: !!CONFIG.net, stats: hasStats, count: hasCount }, T = which === 'terms' ? ['利用規約', terms(o), DATE] : ['プライバシーポリシー', privacy(o), PDATE];
  return sheet({ title: T[0], wide: true, body: h('div.lgl', h('p.sub', `最終更新日：${T[2]}`), T[1].map(([t, ...ls]) => [h('h3', t), ls.map(l => Array.isArray(l) ? h('ul.note', l.map(x => h('li', x))) : h('p', l))])), actions: [['とじる', 1, 'pri']] });
}
export const legalLine = verb => !CONFIG.off && h('p.agr', verb, h('button', { type: 'button', onclick: () => legal('terms') }, '利用規約'), 'と', h('button', { type: 'button', onclick: () => legal('privacy') }, 'プライバシーポリシー'), 'に同意したことになります。');
export const legalCard = () => !CONFIG.off && h('div.card', h('h3', '利用規約など'), h('div.row.lgb', btn('利用規約', () => legal('terms'), 's gr'), btn('プライバシーポリシー', () => legal('privacy'), 's gr')), h('p.small.sub.mt', CONFIG.mail ? `お問い合わせ：${CONFIG.mail}` : 'お問い合わせ先は、準備中です。'));
