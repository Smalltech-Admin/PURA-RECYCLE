import { parsePriceAmount, type PriceItem } from '@/lib/getPrices';

type Size = 'sm' | 'md' | 'lg';

// 全商品カード共通の価格表示ルール。
//
// スプレッドシートに書いてある内容をそのまま出す。サイト側で言葉を作らない
// （「価格未設定」「-」のような、シートに無い文字を足さない）。
//
// - 数字として読めれば金額として組み、シートの「単位」を添える
// - 数字で読めない値（「調整中」「要問合せ」など）は、その文字だけを出す
// - 空欄なら金額は出さず、単位だけ出す
// - 税区分（税込・税抜）もシートの値をそのまま。空欄なら出さない
const SIZES: Record<Size, { num: string; unit: string; tax: string; text: string }> = {
  sm: {
    num: 'text-xl md:text-2xl',
    unit: 'text-xs',
    tax: 'text-[11px]',
    text: 'text-base md:text-lg',
  },
  md: {
    num: 'text-2xl md:text-3xl',
    unit: 'text-xs md:text-sm',
    tax: 'text-xs',
    text: 'text-lg md:text-xl',
  },
  lg: {
    num: 'text-3xl md:text-4xl',
    unit: 'text-sm md:text-base',
    tax: 'text-sm',
    text: 'text-xl md:text-2xl',
  },
};

export function PriceTag({
  price,
  loading = false,
  size = 'md',
}: {
  price?: PriceItem;
  loading?: boolean;
  size?: Size;
}) {
  const s = SIZES[size];

  if (loading) return <span className="text-gray-400">...</span>;
  // シートにその品目の行が無い。単位も税区分も分からないので、何も言わない。
  if (!price) return null;

  const unit = String(price.unit ?? '').trim();
  const unitEl = unit ? (
    <span className={`${s.unit} text-gray-600 whitespace-nowrap`}>{unit}</span>
  ) : null;

  const amount = parsePriceAmount(price.price);
  if (amount === null) {
    const text = String(price.price ?? '').trim();
    // 「調整中」「要問合せ」など。打った文字をそのまま出す。
    // 長い文を書かれても枠からはみ出させない（中身は隠さず折り返す）。
    if (text !== '') {
      return <span className={`${s.text} font-bold text-orange-500 break-words`}>{text}</span>;
    }
    // 価格が空欄。金額は出さず、単位だけ出す。
    return unitEl;
  }

  const tax = String(price.tax ?? '').trim();
  return (
    <div className="leading-tight">
      <p>
        <span className={`${s.num} font-bold text-red-600`}>{amount.toLocaleString()}</span>
        {unitEl}
      </p>
      {tax ? <p className={`${s.tax} text-gray-600`}>（{tax}）</p> : null}
    </div>
  );
}
