import { parsePriceAmount, type PriceItem } from '@/lib/getPrices';

type Size = 'sm' | 'md' | 'lg';

// 全商品カード共通の価格表示ルール。
// - 金額＋単位は1行目（単位は whitespace-nowrap で途中改行させない／入らなければ単位ごと改行）
// - 税込／税抜はシートの「税区分」に従う。必ず最終行
// - 数字で読めない値（「調整中」「要問合せ」など）は、入力された文字をそのまま出す。
//   ここで Number() を素通しすると、画面に NaN が出る。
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
  emptyLabel = '価格未設定',
}: {
  price?: PriceItem;
  loading?: boolean;
  size?: Size;
  emptyLabel?: string;
}) {
  const s = SIZES[size];

  if (loading) return <span className="text-gray-400">...</span>;
  if (!price) return <span className="text-gray-400">{emptyLabel}</span>;

  const amount = parsePriceAmount(price.price);
  if (amount === null) {
    // 空欄は「0円」ではない。未設定として扱い、金額を名乗らせない。
    // ダッシュだけの入力も未設定にする。カードの既定の表示が「-」なので、
    // 同じ見た目が「空欄」と「打った文字」の二通りで出るのを避ける。
    const text = String(price.price ?? '').trim();
    if (text === '' || /^[-–—ー]+$/.test(text)) {
      return <span className="text-gray-400">{emptyLabel}</span>;
    }
    // 長い文を書かれても枠からはみ出させない。中身は隠さず折り返す。
    return <span className={`${s.text} font-bold text-orange-500 break-words`}>{text}</span>;
  }

  const unit = price.unit?.replace('円/', '') || 'kg';
  return (
    <div className="leading-tight">
      <p>
        <span className={`${s.num} font-bold text-red-600`}>{amount.toLocaleString()}</span>
        <span className={`${s.unit} text-gray-600 whitespace-nowrap`}>円/{unit}</span>
      </p>
      {/* 自サイトの控え（prices.json）はこの項目が入る前に作られたものが残りうる。
          その場合に「税抜」と名乗らせないため、はっきり false のときだけ税抜にする。 */}
      <p className={`${s.tax} text-gray-600`}>
        （{price.taxIncluded === false ? '税抜' : '税込'}）
      </p>
    </div>
  );
}
