// 自分で書きかえるところは、このファイルだけ。空（''）のままなら、そのボタンやお知らせはアプリに出ない。
export const CONFIG = {
  id: 'ayumi.shogi.app',  // Google Playでのアプリの番号（公開したら、ずっと変えられない）
  mail: 'shogiayumi@gmail.com',   // 問い合わせ先のメールアドレス。利用規約・プライバシーポリシー・「感想を送る」に出る

  // ブラウザ版だけで使うもの（Androidアプリを作るときは、自動で空になる）
  support: 'https://ofuse.me/e904d24c',   // 応援ページのアドレス
  supportName: 'OFUSE',   // そのサービスの名前
  supportHint: '「ファンレターを送る」から、好きな金額で応援できます。',   // そのページでの応援のしかた
  site: 'https://ayumi-shogi.github.io/',   // ブラウザ版のアドレス
  testers: '',            // テスターを募集している間だけ書く。Googleグループのアドレス
  play: '',               // Google Playで公開したら、そのページのアドレス。「Android版」のボタンが出る
  net: '',                // 友だち対戦のサーバーのアドレス（server フォルダの中身を置いた場所）。空の間は、友だち対戦のボタンが出ない
  soon: true,              // 友だち対戦をまだ開けていない間、「準備中」と出す（net を入れたら自動で消える）
  count: 'https://ayumi-kaisu.ayumi-shogi.workers.dev/',   // 使われた回数（対局、レッスン、問題、振り返り）を数えるサーバーのアドレス（server/count）。空の間は、数えないし、その説明も出ない
  stats: 'a9205d78b1e74577bf0d1b605614119a',   // アクセス解析（Cloudflare Web Analytics）の番号。ページにそのまま出るもので、かくさなくていい。空にすると、数えるのも、その説明も止まる

  // Android版だけで使うもの
  storeSupport: '',       // GitHub Sponsorsのアドレス。はじめは空。足すときは、更新として審査に出す
  storeSupportName: 'GitHub Sponsors',

  preview: false,         // お試し用のアプリだけ true（外のページへのボタンは押せず、広告は見本が出る）
};
