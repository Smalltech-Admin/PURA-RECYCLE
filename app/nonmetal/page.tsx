'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AppImage as Image } from '@/components/AppImage';
import { usePrices } from '@/lib/usePrices';
import { findRow, isVisibleItem } from '@/lib/getPrices';
import { NonmetalSidebar } from '@/components/NonmetalSidebar';
import { UpBadge } from '@/components/UpBadge';
import { PriceTag } from '@/components/PriceTag';
import { PRODUCTS } from '@/lib/products';
import { withBasePath } from '@/lib/basePath';

export default function NonmetalPage() {
  const { prices, loading } = usePrices();

  // レンダリング後にURLハッシュへスクロール
  // （サイドバーの品目リンクが /nonmetal#<id> で来る）。
  // 商品カードは買取価格を取ってから並ぶので、読込が終わるまで待つ。
  //
  // 飛び先の余白は .scroll-anchor（globals.css）が持つ。ここで高さを計算しない。
  // スマホは固定ヘッダーの分を避ける必要があり、同じ計算を2か所に書くと
  // ヘッダーを直したときに片方だけ取り残される。
  useEffect(() => {
    if (loading) return;
    const hash = window.location.hash;
    if (!hash) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(hash.slice(1));
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [loading]);

  function findPrice(productName: string) {
    return findRow(prices, productName);
  }

  // 表示する商品。判定は lib/getPrices.ts の isVisibleItem が持つ。
  // ここに条件を書き写さない（書き写すと片方だけ取り残される）。
  const visibleProducts = PRODUCTS.filter((p) => isVisibleItem(findRow(prices, p.name)));

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* 見出しは文字で出す。
          以前のバナー（hero-banner.jpg）は「非鉄金属買取」の文字が画像に
          焼き込まれていたため、この見出しを sr-only で隠していた。
          ヤードの写真に差し替えて文字が無くなったので、文字で出し直している。
          画像に文字を戻すときは、ここも一緒に戻す。 */}
      <h1
        className="text-4xl md:text-5xl font-black mb-4 text-center"
        style={{
          color: '#111111',
          WebkitTextStroke: '3.5px #FACC15',
          paintOrder: 'stroke fill',
          fontFamily: 'var(--font-noto-sans-jp), "Hiragino Sans", "Yu Gothic", sans-serif',
        }}
      >
        非鉄金属買取
      </h1>
      {/* ヘッダー画像（モバイルは横幅いっぱい・PCは中央）。
          トップページ（app/page.tsx）のヒーローと、リンクを貼ったときの
          プレビュー（app/layout.tsx の openGraph）と同じファイルを指している。
          差し替えるときは3箇所の見え方を確認する。 */}
      <div className="mb-6 -mx-4 md:mx-auto md:max-w-5xl">
        <Image
          src="/images/top-yard.jpg"
          alt="株式会社プラ・リサイクルのヤード外観。ピカ銅・上銅・砲金・VA線の買取看板"
          width={1020}
          height={552}
          className="rounded-none w-full h-auto"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-6">
        {/* 左サイドバー */}
        <aside>
          <NonmetalSidebar current="" />
        </aside>

        {/* メイン: 全商品一覧 */}
        <div>
          {loading && (
            <p className="text-gray-400 animate-pulse text-center py-12">買取価格を読み込み中...</p>
          )}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {visibleProducts.map((product) => {
              const price = findPrice(product.name);
              return (
                <Link
                  key={product.id}
                  id={product.id}
                  href={`/nonmetal/${product.id}`}
                  className="flex flex-col h-72 bg-white rounded-none shadow-md overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-[1.03] scroll-anchor border-2 border-brand"
                >
                  {/* 写真エリア（7） */}
                  <div className="relative overflow-hidden flex-[7] min-h-0">
                    {product.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={withBasePath(product.image)}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={withBasePath('/images/Logo.jpg')}
                          alt="プラ・リサイクル"
                          className="h-20 w-20 rounded-full opacity-50"
                        />
                      </div>
                    )}
                    {price?.direction === 'UP' && <UpBadge size="lg" />}
                  </div>
                  {/* 文字エリア（3） */}
                  <div className="p-2 text-center flex-[3] min-h-0 flex flex-col justify-center">
                    <h3 className="font-bold text-gray-800 text-lg mb-1 leading-tight">{product.name}</h3>
                    <div>
                      <PriceTag price={price} loading={loading} size="md" />
                    </div>
                    {/* 商品説明文は非表示 */}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
