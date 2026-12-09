import type { MetadataRoute } from 'next';
import { getPublishedProducts } from '@/lib/publishedProducts';

export const dynamic = 'force-static';

// 公開先のURL。CI では actions/configure-pages の base_url が渡る
// （github.io のサブパス公開でも、独自ドメインでも、実際の公開先になる）。
// 既定値は移管後の本番URL。app/layout.tsx と同じ扱いに揃えている。
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://pura-recycle.com';

// 固定ページ。ここに書いたURLは app/ 配下に同名のページが実在すること。
// 「将来作る予定のページ」を先に入れない（Google には404として記録される）。
const STATIC_PAGES = [
  { path: '', priority: 1.0, changeFrequency: 'weekly' as const },
  { path: '/nonmetal', priority: 0.9, changeFrequency: 'weekly' as const },
  { path: '/businessinfo', priority: 0.7, changeFrequency: 'monthly' as const },
  { path: '/company', priority: 0.6, changeFrequency: 'monthly' as const },
  { path: '/access', priority: 0.6, changeFrequency: 'yearly' as const },
  { path: '/contact', priority: 0.8, changeFrequency: 'yearly' as const },
];

/**
 * 品目ページは lib/publishedProducts.ts から作る。ここで URL を並べ直さない。
 *
 * app/nonmetal/[id]/page.tsx の generateStaticParams も同じ関数から
 * ページを作っているので、この書き方なら sitemap と実在するページが必ず一致する。
 * シートで非表示にした品目は、ページも作られずサイトマップにも載らない。
 *
 * 以前は URL を手で並べていたため、ページ構成を変えたときに sitemap だけが
 * 取り残されていた（2026-12-01 時点で /machine・/motercar と
 * /nonmetal の旧カテゴリ8本の計10本が404。実在する品目ページ42本は
 * 1本も載っていなかった）。
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const pages = [
    ...STATIC_PAGES.map((p) => ({
      url: `${SITE_URL}${p.path}`,
      priority: p.priority,
      changeFrequency: p.changeFrequency,
    })),
    ...getPublishedProducts().map((product) => ({
      url: `${SITE_URL}/nonmetal/${product.id}`,
      priority: 0.8,
      changeFrequency: 'weekly' as const,
    })),
  ];

  return pages.map((page) => ({ ...page, lastModified: now }));
}
