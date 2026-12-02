// 旧サイト（.htm）のURLを、新サイトの該当ページへ転送するHTMLを作る。
//
// 2026-11-30 に旧サイトから入れ替えたとき、旧URLが全部404になった。
// Search Console の記録では、3か月のクリック7回のうち3回が /company.htm 経由で、
// 旧URLには順位が付いていた。行き止まりにすると、その評価も流入も失う。
//
// GitHub Pages はサーバー側の転送（301）を返せないので、旧パスにHTMLを置き、
// canonical と meta refresh で新しいURLを指す。Google はこれを転送として扱う。
//
// 旧URLの一覧は Wayback Machine から取得した（2015〜2018年の記録・全20本）。
// / と /index.html は今も200で返るため、ここには含めない。
//
// 使い方: node scripts/make-legacy-redirects.mjs
// 作ったファイルは public/ に置かれ、そのまま out/ へ複製される。

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://pura-recycle.com';
const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

// 旧パス → 新しい行き先
const REDIRECTS = {
  // 同じ内容のページがある
  'access.htm': '/access',
  'businessinformation.htm': '/businessinfo',
  'company.htm': '/company',
  'contact.htm': '/contact',
  'nonmetal.htm': '/nonmetal',

  // 旧サイトは品目を分類ごとに別ページに分けていた。新サイトは1枚の一覧に統合。
  'nonmetal-battery.htm': '/nonmetal',
  'nonmetal-densen.htm': '/nonmetal',
  'nonmetal-dou.htm': '/nonmetal',
  'nonmetal-hoile.htm': '/nonmetal',
  'nonmetal-moter.htm': '/nonmetal',
  'nonmetal-namari.htm': '/nonmetal',
  'nonmetal-radieter.htm': '/nonmetal',
  'nonmetal-shinchuu.htm': '/nonmetal',
  'nonmetal-t-kin.htm': '/nonmetal',

  // ごあいさつ。新サイトでは会社概要に含まれる。
  'salutation.htm': '/company',

  // 建設重機・自動車。新サイトにも app/machine・app/motercar があるが無効化中。
  // トップページに両方の記述があるため、当面はトップへ送る。
  // 専用ページを有効にしたら、ここを '/machine' '/motercar' に変える。
  'machine.htm': '/',
  'motercar.htm': '/',

  // 新サイトに該当ページが無い。
  // 利用者向けサイトマップはフッターに統合、プライバシーポリシーは未作成。
  'sitemap.htm': '/',
  'privacy.htm': '/',
};

function page(to) {
  const url = `${SITE}${to}`;
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ページは移動しました | 株式会社プラ・リサイクル</title>
<link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=${url}">
<style>body{font-family:"Hiragino Sans","Yu Gothic",sans-serif;margin:3rem 1rem;line-height:1.8;color:#171717}</style>
</head>
<body>
<p>このページは移動しました。</p>
<p><a href="${url}">${url}</a></p>
</body>
</html>
`;
}

await mkdir(PUBLIC_DIR, { recursive: true });
const entries = Object.entries(REDIRECTS);
await Promise.all(entries.map(([from, to]) => writeFile(join(PUBLIC_DIR, from), page(to), 'utf8')));
console.log(`転送用のHTMLを ${entries.length} 本作りました（public/）`);
