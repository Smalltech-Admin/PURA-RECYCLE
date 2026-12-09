import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PRODUCTS } from '@/lib/products';
import { getPublishedProducts } from '@/lib/publishedProducts';
import { ProductDetail } from '@/components/ProductDetail';

/**
 * 作るページは「買取一覧に出ている品目」だけ（lib/publishedProducts.ts）。
 * ここで PRODUCTS を全件並べると、シートで非表示にした品目のページが
 * URLを直接開くと見えてしまう。output: 'export' なので、ここに出さなければ
 * そのURLは404になる。
 */
export function generateStaticParams() {
  return getPublishedProducts().map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = PRODUCTS.find((p) => p.id === id);
  return {
    title: product ? `${product.name}の買取` : '商品詳細',
    description: product
      ? `${product.name}の買取価格・注意事項。埼玉県新座市の株式会社プラ・リサイクル。`
      : undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = PRODUCTS.find((p) => p.id === id);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}
