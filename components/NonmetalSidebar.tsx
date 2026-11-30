'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PRODUCTS } from '@/lib/products';
import { usePrices } from '@/lib/usePrices';
import type { PriceItem } from '@/lib/getPrices';

export function NonmetalSidebar({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const { prices, loading } = usePrices();

  // 載せる品目はスプレッドシートの「サイドバーに表示」で決まる。
  // 読込中はサイト側の既定（products.ts の sidebar）を出し、
  // 取得できた時点でシートの指定に置き換わる。
  const items = PRODUCTS.filter((p) => {
    if (loading) return p.sidebar;
    const row = prices.find((pr) => pr.subcategory === p.name);
    return row !== undefined && !row.hidden && row.sidebar;
  });

  const currentLabel = PRODUCTS.find((i) => i.id === current)?.name || '取扱い品目';

  return (
    <div className="border rounded-none bg-white overflow-hidden sticky top-28">
      <h3
        className="bg-brand text-[color:var(--c-on-brand)] text-sm font-bold px-3 py-2 md:cursor-default cursor-pointer flex justify-between items-center"
        onClick={() => setOpen(!open)}
      >
        <span className="md:hidden">{currentLabel}</span>
        <span className="hidden md:inline">取扱い品目</span>
        <svg
          className={`w-4 h-4 md:hidden transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </h3>
      <ul className={`text-sm divide-y ${open ? 'block' : 'hidden'} md:block`}>
        {items.map((item) => {
          const isActive = current === item.id;
          return (
            <li key={item.id}>
              <Link
                href={`/nonmetal#${item.id}`}
                className={`block px-3 py-2 transition-colors ${
                  isActive
                    ? 'bg-brand text-[color:var(--c-on-brand)] font-bold'
                    : 'text-gray-700 hover:bg-green-50 hover:text-brand-dark'
                }`}
                onClick={() => setOpen(false)}
              >
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
