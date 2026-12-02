'use client';

import Link from 'next/link';
import { AppImage as Image } from '@/components/AppImage';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const NAV_ITEMS = [
  { href: '/', label: 'ホーム' },
  { href: '/nonmetal', label: '非鉄金属買取' },
  { href: '/businessinfo', label: '買取の案内' },
  { href: '/company', label: '会社概要' },
  { href: '/access', label: 'アクセス' },
  { href: '/contact', label: 'お問合せ' },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname.startsWith(href);
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const topRowRef = useRef<HTMLDivElement>(null);

  // 固定ヘッダーの高さを実測して CSS に渡す。ハッシュで飛ぶ先（.scroll-anchor）、
  // 貼り付く要素（.sticky-below-header）、開いたメニューの高さの上限
  // （.menu-below-header）が、この値を見ている。
  //
  // 数値を手で書くと静かにズレる。幅320pxでは社名が折り返してヘッダーが120pxになり、
  // 手書きの112pxでは足りなかった。文字を大きくする設定でも同じことが起きる。
  //
  // 測るのは常に出ている上段だけ。ヘッダー全体を測ると、メニューを開いた瞬間に
  // 高さが約520pxへ跳ね、ハッシュの飛び先が画面のはるか下になる。
  useEffect(() => {
    const el = topRowRef.current;
    if (!el) return;
    const apply = () =>
      document.documentElement.style.setProperty(
        '--header-measured',
        `${Math.round(el.getBoundingClientRect().height)}px`
      );
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // ヘッダーを画面上部に固定するかどうかは、画面幅で分ける。
  //
  // - スマホ（md 未満）: 固定する。閉じた状態で約105pxと低いので本文の邪魔にならず、
  //   どこまで下がっても電話番号とメニューに手が届く。
  // - PC（md 以上）: 固定しない（本文と一緒に流れる）。ロゴ＋社名＋電話＋メニューで
  //   約145pxあり、固定すると常に画面を占める。
  //
  // 固定する高さは globals.css の --header-offset が持つ。ハッシュで飛ぶ先
  // （.scroll-anchor）と貼り付く要素（.sticky-below-header）がそれを見ている。
  // ここの高さを変えたら、あちらも測り直す。
  //
  // ヘッダー自身には overflow を付けない。片方の軸を visible 以外にすると、
  // CSS の規則でもう一方も auto になる。幅320pxでは whitespace-nowrap の社名が
  // 62px はみ出すため、ヘッダーが横スクロールの容器になってしまう
  // （社名が切れて見え、縦のスワイプもヘッダーに吸われる）。
  // 画面が短いときの備えは、開いたメニュー側（.menu-below-header）に持たせる。
  //
  // z-50 は、ヘッダーと開いたメニューを本文より前に出すため
  // （下部の固定メニューは z-40 なので、開いたメニューがその上に乗る）。
  return (
    <header className="bg-white shadow-md sticky top-0 md:relative z-50">
      <div ref={topRowRef} className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between gap-3 min-h-20 md:min-h-24 py-2">
          <div className="flex items-center gap-2 md:gap-4 min-w-0">
            <Link href="/" className="shrink-0">
              <Image
                src="/images/Logo.jpg"
                alt="PRロゴ"
                width={90}
                height={90}
                className="h-16 md:h-20 w-auto rounded-full"
                priority
              />
            </Link>
            <div className="leading-tight min-w-0">
              <Link href="/" className="block">
                <p
                  className="text-2xl md:text-4xl lg:text-5xl font-black tracking-wide leading-tight whitespace-nowrap"
                  style={{
                    color: 'var(--c-brand-name)',
                    WebkitTextStroke: '3.5px #000',
                    paintOrder: 'stroke fill',
                    letterSpacing: '0em',
                    fontFamily: 'var(--font-noto-sans-jp), "Hiragino Sans", "Yu Gothic", sans-serif',
                  }}
                >
                  PURA RECYCLE CO.,LTD
                </p>
                <div className="flex items-baseline gap-1 whitespace-nowrap mt-0.5">
                  <span
                    className="text-lg md:text-xl lg:text-2xl font-black tracking-wider"
                    style={{
                      color: 'var(--c-brand-name)',
                      WebkitTextStroke: '2.5px #000',
                      paintOrder: 'stroke fill',
                      fontFamily: 'var(--font-noto-sans-jp), "Hiragino Sans", "Yu Gothic", sans-serif',
                    }}
                  >
                    株式会社
                  </span>
                  <span
                    className="text-xl md:text-2xl lg:text-3xl font-black tracking-wide"
                    style={{
                      color: 'var(--c-brand-name)',
                      WebkitTextStroke: '2.5px #000',
                      paintOrder: 'stroke fill',
                      fontFamily: 'var(--font-noto-sans-jp), "Hiragino Sans", "Yu Gothic", sans-serif',
                    }}
                  >
                    プラ・リサイクル
                  </span>
                </div>
              </Link>
              {/* モバイル専用: 「お問い合わせはこちら」緑囲み ＋ 右に電話番号（番号タップで発信） */}
              <div className="md:hidden flex items-center gap-2 mt-1">
                <span className="bg-brand text-[color:var(--c-on-brand)] font-black text-xs rounded-full px-3 py-1 whitespace-nowrap shrink-0">
                  お問い合わせはこちら
                </span>
                <a
                  href="tel:048-483-6687"
                  className="flex items-center gap-1 font-black text-base sm:text-lg tracking-tight whitespace-nowrap text-gray-900 hover:underline"
                  aria-label="048-483-6687 に電話する"
                >
                  <svg className="w-4 h-4 text-brand-dark" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                  </svg>
                  048-483-6687
                </a>
              </div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            {/* お問い合わせ（左・大）= 048 */}
            <div className="text-left">
              <p className="text-[10px] md:text-xs font-bold text-gray-700 tracking-wider leading-tight whitespace-nowrap">お問い合わせはこちら</p>
              <a
                href="tel:048-483-6687"
                className="font-black text-2xl lg:text-3xl hover:underline leading-none whitespace-nowrap"
                style={{ color: 'var(--c-brand-phone)', WebkitTextStroke: '1px #000', paintOrder: 'stroke fill', letterSpacing: '0.05em' }}
              >
                048-483-6687
              </a>
              <p className="text-[10px] md:text-xs font-bold text-gray-700 tracking-wider mt-1 whitespace-nowrap">営業時間: AM8:30〜PM7:00 / 年中無休</p>
            </div>
            {/* フリーダイヤル / FAX（右・二段） */}
            <div className="text-left border-l border-gray-300 pl-4">
              <a
                href="tel:0120-472-872"
                className="block font-bold text-sm lg:text-base hover:underline leading-tight whitespace-nowrap"
                style={{ color: 'var(--c-brand-phone)', WebkitTextStroke: '0.6px #000', paintOrder: 'stroke fill', letterSpacing: '0.05em' }}
              >
                フリーダイヤル: 0120-472-872
              </a>
              <span
                className="block font-bold text-sm lg:text-base leading-tight mt-0.5 whitespace-nowrap"
                style={{ color: 'var(--c-brand-phone)', WebkitTextStroke: '0.6px #000', paintOrder: 'stroke fill', letterSpacing: '0.05em' }}
              >
                FAX: 048-483-6688
              </span>
              <p className="text-[10px] md:text-xs font-bold text-gray-700 tracking-wider mt-1 whitespace-nowrap">FAX 24時間OK</p>
            </div>
          </div>

          <button
            className="md:hidden p-2 text-gray-600"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="メニュー"
          >
            {menuOpen ? (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>

        <nav className="hidden md:block border-t border-gray-100">
          <ul className="flex flex-wrap justify-center gap-0">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              const isContact = item.href === '/contact';
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block px-5 py-3 font-bold transition-colors border-b-3 ${
                      active
                        ? 'text-[color:var(--c-on-brand)] bg-brand border-brand'
                        : 'text-gray-700 border-transparent hover:text-brand-dark hover:bg-green-50 hover:border-green-400'
                    } ${isContact ? 'text-base' : 'text-sm'}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {menuOpen && (
        <nav className="md:hidden bg-white border-t border-gray-100 menu-below-header">
          <div className="px-4 py-3 border-b border-gray-100 text-left">
            <p className="text-[10px] md:text-xs font-bold text-gray-700 tracking-wider">フリーダイヤル</p>
            <a
              href="tel:0120-472-872"
              className="block font-black text-2xl"
              style={{ color: 'var(--c-brand-phone)', WebkitTextStroke: '0.8px #000', paintOrder: 'stroke fill', letterSpacing: '0.05em' }}
            >
              0120-472-872
            </a>
            <div className="flex gap-3 mt-2">
              <a
                href="tel:048-483-6687"
                className="font-bold text-sm"
                style={{ color: 'var(--c-brand-phone)', WebkitTextStroke: '0.4px #000', paintOrder: 'stroke fill', letterSpacing: '0.05em' }}
              >
                TEL: 048-483-6687
              </a>
              <span
                className="font-bold text-sm"
                style={{ color: 'var(--c-brand-phone)', WebkitTextStroke: '0.4px #000', paintOrder: 'stroke fill', letterSpacing: '0.05em' }}
              >
                FAX: 048-483-6688
              </span>
            </div>
            <p className="text-[10px] md:text-xs font-bold text-gray-700 tracking-wider mt-1">年中無休 AM8:30〜PM7:00 / FAX 24時間OK</p>
          </div>
          <ul>
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block px-6 py-3 border-b border-gray-50 transition-colors ${
                      active
                        ? 'text-[color:var(--c-on-brand)] bg-brand font-bold'
                        : 'text-gray-700 hover:text-brand-dark hover:bg-green-50'
                    }`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
