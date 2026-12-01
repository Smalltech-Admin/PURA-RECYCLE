'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { UpBadge } from '@/components/UpBadge';
import { PriceTag } from '@/components/PriceTag';
import { withBasePath } from '@/lib/basePath';
import type { PriceItem } from '@/lib/getPrices';
import type { PRODUCTS } from '@/lib/products';

type Product = (typeof PRODUCTS)[number];

/** 同時に見せる枚数 */
const VISIBLE = 3;
/** 1枚進むまでの待ち時間 */
const INTERVAL_MS = 4000;
/** スライドの所要時間（CSSのtransitionと必ず同じ値にする） */
const SLIDE_MS = 600;

type Props = {
  products: Product[];
  prices: PriceItem[];
  loading: boolean;
};

/**
 * トップページ上部の商品カード。
 * 3件以下はそのまま並べる（2件なら3つ目は空く）。
 * 4件以上のときだけ、4秒ごとに1枚ずつ横へ送って循環させる。
 */
export function TopProductsRow({ products, prices, loading }: Props) {
  const total = products.length;
  const rotating = total > VISIBLE;

  const [index, setIndex] = useState(0);
  const [sliding, setSliding] = useState(true);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  // 端末側で「視差効果を減らす」を選んでいる人には自動で動かさない
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduceMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  // 件数が変わったら先頭に戻す（描画中に調整する。effect で書くと余分な再描画になる）
  const [knownTotal, setKnownTotal] = useState(total);
  if (knownTotal !== total) {
    setKnownTotal(total);
    setIndex(0);
    setSliding(true);
  }

  const autoplay = rotating && !paused && !reduceMotion;
  useEffect(() => {
    if (!autoplay) return;
    const timer = setInterval(() => setIndex((i) => i + 1), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [autoplay]);

  // 末尾に足した複製まで来たら、動きを切って先頭へ戻す（継ぎ目を見せない）
  useEffect(() => {
    if (!rotating || index < total) return;
    const timer = setTimeout(() => {
      setSliding(false);
      setIndex(0);
    }, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [rotating, index, total]);

  // 先頭へ戻した次の描画で、動きを戻す
  useEffect(() => {
    if (sliding) return;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setSliding(true)));
    return () => cancelAnimationFrame(raf);
  }, [sliding]);

  if (total === 0) return <div className="grid grid-cols-3 gap-3" />;

  // 循環させるため、先頭のVISIBLE枚を末尾に複製する
  const track = rotating ? [...products, ...products.slice(0, VISIBLE)] : products;
  // 3件以下のときは3枠ぶんの幅に収める（2件なら3つ目が空く）
  const count = rotating ? track.length : VISIBLE;

  return (
    <div
      className="overflow-hidden -mx-1.5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="flex"
        style={{
          width: `${(count / VISIBLE) * 100}%`,
          transform: `translateX(-${(index / count) * 100}%)`,
          transition: sliding ? `transform ${SLIDE_MS}ms ease-in-out` : 'none',
        }}
      >
        {track.map((product, i) => {
          const price = prices.find((p) => p.subcategory === product.name);
          // 末尾の複製は読み上げ・タブ移動の対象から外す
          const isClone = rotating && i >= total;
          return (
            <div
              key={`${product.id}-${i}`}
              className="shrink-0 px-1.5"
              style={{ width: `${100 / count}%` }}
              aria-hidden={isClone || undefined}
            >
              {/* h-full: 並びの箱は flex で高さがそろう（既定の stretch）ので、
                  カードをその高さまで伸ばす。価格の行数が品目で違っても
                  カードの下端がばらつかない。 */}
              <Link
                href={`/nonmetal/${product.id}`}
                tabIndex={isClone ? -1 : undefined}
                className="flex h-full flex-col bg-white/90 rounded-none shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 hover:scale-[1.02] border-4"
                style={{ borderColor: 'var(--c-card-border)' }}
              >
                <div className="relative overflow-hidden h-[130px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={withBasePath(product.image)}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                  {price?.direction === 'UP' && <UpBadge />}
                </div>
                <div className="p-3 text-center">
                  <p className="font-black text-gray-800 text-lg md:text-xl mb-1 leading-tight">
                    {product.name}
                  </p>
                  <div>
                    <PriceTag price={price} loading={loading} size="sm" />
                  </div>
                </div>
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
