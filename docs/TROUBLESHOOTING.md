# つまずいたところ

## globals.css を直したのに、ビルドしたCSSに入らない

### 症状

`app/globals.css` にクラスや CSS 変数を足して `npm run build` を通したのに、
`out/_next/static/chunks/*.css` に入っていない。
画面では `getComputedStyle(...).getPropertyValue('--変数名')` が空文字を返し、
`calc(var(--変数名) + 1rem)` を使った指定が丸ごと効かない
（`position: sticky` を書いても `top` が決まらず貼り付かない、など）。

同じファイルの既存の記述（`.holographic-bg` など）は入っているので、
「CSS 自体は読まれている」ように見える。そこが紛らわしい。

### 原因

`.next` に残ったビルドキャッシュ。globals.css の変更が拾われないまま、
前回のCSSが `out/` へ書き出される。

### 直し方

```
rm -rf .next out && npm run build
```

GitHub Actions は毎回まっさらなので、本番のデプロイでは起きない。
<strong>手元で画面を確認するときだけ起きる。</strong>
CSS を触ったのに見た目が変わらないときは、コードを疑う前にこれを試す。

### 確かめ方

書き出されたCSSに入っているかを直接見る。

```
grep -o -- "--header-offset:[^;}]*" out/_next/static/chunks/*.css
```

2026-12-02 に、モバイルの固定ヘッダーを戻す作業で踏んだ。
