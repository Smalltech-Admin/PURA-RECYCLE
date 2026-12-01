import { formatPriceAmount, PRICE_SEPARATOR_SOURCE, type PriceItem } from '@/lib/getPrices';

type Size = 'sm' | 'md' | 'lg';

// 全商品カード共通の価格表示ルール。
//
// スプレッドシートに書いてある内容をそのまま出す。サイト側で言葉を作らない
// （「価格未設定」「-」のような、シートに無い文字を足さない）。
//
// - 数字として読めれば金額として組み、シートの「単位」を添える。
//   「1860/1760」のように金額が2つ並んでいても金額として扱い、
//   打たれた文字をそのまま出す（桁区切りも足さない・消さない）
// - 数字で読めない値（「調整中」「要問合せ」など）は、その文字だけを出す
// - 空欄なら金額は出さず、単位だけ出す
// - 税区分（税込・税抜）もシートの値をそのまま。空欄なら出さない
//
// どの状態でも「金額を出したときと同じ高さ」を取る。価格の有無でカードの
// 下端がばらつき、並びがガタつくため。高さは見えない字で確保しているので、
// 字の大きさを変えても付いてくる（数値を直書きしない）。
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

// 数字と区切りの並びは、ブラウザには1つの塊に見える。幅の狭いカードでも
// 折り返されず、右端が切れる（スマホのトップで「1860/176」と出た）。
// 区切りのうしろに <wbr> を置いて、ここで折り返してよいと教える。
//
// 区切りの定義は lib/getPrices.ts が持つ。ここで並べ直さない
// （片方だけ足すと、金額としては通るのに折り返されず切れる）。
const SEPARATOR_SPLIT = new RegExp(`(${PRICE_SEPARATOR_SOURCE})`);

function withBreakPoints(amount: string): React.ReactNode[] {
  // 取り出した組のうち、奇数番目が区切り。そのうしろで折り返してよい。
  return amount.split(SEPARATOR_SPLIT).flatMap((part, i) => {
    if (!part) return [];
    return i % 2 === 1 ? [part, <wbr key={i} />] : [part];
  });
}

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

  // 1行目の高さを金額の字の大きさで決める。幅ゼロの字なので見えない。
  const line1Spacer = (
    <span className={s.num} aria-hidden="true">
      {'\u200B'}
    </span>
  );

  // 2行目。税区分が無いときも場所だけ取り、1行目だけの状態を作らない。
  const taxLine = (tax: string) => (
    <p className={`${s.tax} text-gray-600`}>{tax === '' ? '\u00A0' : `（${tax}）`}</p>
  );

  const frame = (body: React.ReactNode, tax = '') => (
    <div className="leading-tight">
      <p>
        {line1Spacer}
        {body}
      </p>
      {taxLine(tax)}
    </div>
  );

  if (loading) return frame(<span className="text-gray-400">...</span>);
  // シートにその品目の行が無い。単位も税区分も分からないので、何も言わない。
  if (!price) return frame(null);

  const unit = String(price.unit ?? '').trim();
  const unitEl = unit ? (
    <span className={`${s.unit} text-gray-600 whitespace-nowrap`}>{unit}</span>
  ) : null;

  const amount = formatPriceAmount(price.price);
  if (amount === null) {
    const text = String(price.price ?? '').trim();
    // 「調整中」「要問合せ」など。打った文字をそのまま出す。
    // 長い文を書かれても枠からはみ出させない（中身は隠さず折り返す）。
    if (text !== '') {
      return frame(
        <span className={`${s.text} font-bold text-orange-500 break-words`}>{text}</span>
      );
    }
    // 価格が空欄。金額は出さず、単位だけ出す。
    return frame(unitEl);
  }

  return frame(
    <>
      {/* break-words: 区切りの無い長い数字を打たれても、切らずに折り返す */}
      <span className={`${s.num} font-bold text-red-600 break-words`}>
        {withBreakPoints(amount)}
      </span>
      {unitEl}
    </>,
    String(price.tax ?? '').trim()
  );
}
