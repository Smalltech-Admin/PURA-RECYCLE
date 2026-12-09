import { createSheetSource } from './sheetSource';

export type PriceItem = {
  category: string;
  subcategory: string;
  price: string;
  unit: string;
  note: string;
  direction: string;
  /** 「非表示にする」が「非表示」のとき true（一覧・ページ・サイドバーから隠す） */
  hidden: boolean;
  /** 「トップページ上部」が「表示」のとき true（トップページ上部のカードに出す） */
  top: boolean;
  /** 「サイドバー」が「表示」のとき true（取扱い品目の一覧に載せる） */
  sidebar: boolean;
  /** 「税区分」の値をそのまま持つ（「税込」「税抜」。空欄・列が無ければ空文字） */
  tax: string;
};

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCSV(text: string): PriceItem[] {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return [];

  // ヘッダー名で列位置を解決（列の追加・削除・並び替えに強い）。
  // 見出しは日本語に変えたが、英語のままのシートでも読めるよう両方を見る。
  const header = parseCSVLine(lines[0]).map((h) => h.trim());
  const find = (...names: string[]) => {
    for (const name of names) {
      const i = header.indexOf(name);
      if (i >= 0) return i;
    }
    return -1;
  };
  const iCat = find('分類', 'category');
  const iSub = find('品目名', 'subcategory');
  const iPrice = find('買取価格', 'price');
  const iUnit = find('単位', 'unit');
  const iNote = find('備考', 'note');
  const iDir = find('価格UPマーク', 'direction');
  // 見出しの言い回しが変わっても読めるよう、この3つは語を含むかで探す
  // （「サイドバー」←「サイドバーに表示」、「トップページ上部」←「トップページに出す」など）。
  const iHidden = header.findIndex((h) => h.includes('非表示'));
  const iTop = header.findIndex((h) => h.includes('トップ'));
  const iSidebar = header.findIndex((h) => h.includes('サイドバー'));
  const iTax = header.findIndex((h) => h.includes('税'));
  const get = (cols: string[], i: number) => (i >= 0 ? cols[i] || '' : '');

  return lines.slice(1).map((line) => {
    const cols = parseCSVLine(line);
    return {
      category: get(cols, iCat),
      subcategory: get(cols, iSub),
      price: get(cols, iPrice),
      unit: get(cols, iUnit),
      note: get(cols, iNote),
      // 「価格UPマーク」はシート上は「表示」。以前は「UP」だったので両方を受ける。
      // 画面側は direction === 'UP' で判定しているため、ここで 'UP' に寄せる。
      direction: get(cols, iDir).trim() === '表示' ? 'UP' : get(cols, iDir).trim(),
      hidden: get(cols, iHidden).trim() === '非表示',
      top: get(cols, iTop).trim() === '表示',
      // サイドバーの列がまだ無いシートでは、分類が「主力」のものを
      // サイドバーに出す（従来と同じ並び）。列を足した時点でそちらが優先される。
      sidebar:
        iSidebar >= 0
          ? get(cols, iSidebar).trim() === '表示'
          : get(cols, iCat).trim() === '主力',
      // シートの値をそのまま持つ。空欄なら画面にも出さない。
      tax: get(cols, iTax).trim(),
    };
  });
}

const SPREADSHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1EG3IdHz6IAUb7Qb75Dn0SspXoLAEWpOSqc_XqGf_IPk/export?format=csv';

export const subscribePrices = createSheetSource<PriceItem>({
  storeKey: '__puraRecyclePrices',
  liveUrl: SPREADSHEET_CSV_URL,
  snapshotPath: '/data/prices.json',
  parse: parseCSV,
});

export function filterByCategory(items: PriceItem[], category: string): PriceItem[] {
  return items.filter((item) => item.category === category);
}

/**
 * その品目を画面に出すか。
 *
 * 買取一覧・サイドバー・トップページ上部のカード・品目ページ・サイトマップが、
 * すべてこの1つを見る。同じ条件を各所に書き写すと、判定を変えたときに
 * 片方だけ取り残される。実際に app/page.tsx がこの判定を持っておらず、
 * 「一覧からは消えているのにトップページ上部には残る」状態になっていた。
 *
 * シートに行が無い品目（undefined）も出さない。買取価格を出せないうえ、
 * シートの「非表示にする」では制御できないため。lib/products.ts にあって
 * シートに行が無い品目が実際に2件あり（並銅・雑品）、一覧から辿れないのに
 * ページとサイトマップにだけ残っていた。
 */
export function isVisibleItem(row: PriceItem | undefined): row is PriceItem {
  return row !== undefined && !row.hidden;
}

/**
 * 品目名を突き合わせるための正規化。
 *
 * 品目名はクライアントが手で打つので、見た目が同じでも別の文字になる。
 * 全角半角（１本線 / 1本線）、単位記号（㎏ / kg）、括弧（（） / ()）、
 * 前後の空白、macOS で入力したときの濁点の分かれ方（NFD）。
 */
function normalizeName(name: unknown): string {
  return String(name ?? '').normalize('NFKC').trim();
}

/**
 * 品目名でシートの行を探す。
 *
 * 一覧・サイドバー・トップページ上部・品目ページ・サイトマップが、すべてこれを使う。
 * 突合を各所に書くと、片側だけ正規化が効いて食い違う。
 *
 * 2026-12-08 から、この突合が「品目ページが存在するか」まで決めるようになった
 * （lib/publishedProducts.ts）。ずれると「一覧には出るのにページが404」、
 * あるいは「ページはあるのに一覧から辿れない」になる。どちらも気づきにくい。
 */
export function findRow(items: PriceItem[], name: string): PriceItem | undefined {
  return items.find((i) => sameItemName(i.subcategory, name));
}

/** 2つの品目名が同じものを指すか。findRow と同じ基準で比べる。 */
export function sameItemName(a: unknown, b: unknown): boolean {
  return normalizeName(a) === normalizeName(b);
}

/**
 * 買取価格の欄は手で打つので、体裁の揺れを先に落としておく。
 *
 * - 全角の数字・記号は半角へ寄せる（「１８６０」「／」も読めるように）
 * - 「円」「¥」は取り除く。単位の欄と二重になるだけで意味を持たない
 * - 空白は消さずに1つへ畳む。消すと「1860 1760」が「18601760」という
 *   まったく別の金額になり、しかも赤字・単位つきの正規の金額として出る。
 *   打ち間違いに見えないので、クライアントも閲覧者も気づけない
 * - 桁区切りのカンマと区切り記号は残す（打ったとおりに画面へ出すため）
 *
 * 控え（prices.json）を手で直して数値が入ることがあるため、文字列に寄せてから扱う。
 */
function normalizePriceText(raw: unknown): string {
  return String(raw ?? '')
    .normalize('NFKC')
    .replace(/[¥円]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 金額を2つ以上並べるときの区切り（「1860/1760」の「/」。空白でも区切れる）。
 *
 * 金額かどうかの判定（この下）と、折り返してよい位置（PriceTag）の両方がこれを見る。
 * 定義を2箇所に書くと、区切りを1つ足したときに片方が取り残され、
 * 「金額としては通るのに折り返されず右端が切れる」という静かな不具合になる。
 */
export const PRICE_SEPARATOR_SOURCE = String.raw`(?:\s*[/〜~・\-ー、]\s*|\s+)`;

// 数字のかたまり。「7,500」のように正しく3桁で区切られた形か、素の数字列だけ受ける。
// 「1860,1760」「18,60」のような中途半端なカンマは受けない。2つの金額なのか
// 桁区切りなのか読めないため、文字としてそのまま出して打ち間違いに気づかせる。
const NUMBER_PART = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?`;
const AMOUNT_PATTERN = new RegExp(
  `^${NUMBER_PART}(?:${PRICE_SEPARATOR_SOURCE}${NUMBER_PART})*$`
);

/**
 * 買取価格の欄の値を、金額として画面に出す文字にする。金額として読めなければ
 * null を返す（呼び出し側が「調整中」などの文字としてそのまま出す）。
 *
 * 金額は1つとは限らない。品位や荷姿で単価が分かれる品目では
 * 「1860/1760」のように2つ並べて入れる。数字と区切りだけでできていれば
 * 金額として扱い、打たれた文字をそのまま返す。
 *
 * 桁区切りを足したり消したりはしない。シートに「7,500」と書けば「7,500」、
 * 「7500」と書けば「7500」と出る。見せ方はシートの側で決められる。
 *
 * 「-50」「1e3」「0x10」のような形は金額として受けない。数字として読んでしまうと
 * 「-50円/kg」と自信を持って出てしまう。形に合わなければ打った文字をそのまま
 * 画面に出し、クライアント自身が打ち間違いに気づけるようにする。
 *
 * 空欄は金額0ではないので null（＝未設定）。0 と打ったときだけ「0」を返す。
 */
export function formatPriceAmount(raw: unknown): string | null {
  const s = normalizePriceText(raw);
  return AMOUNT_PATTERN.test(s) ? s : null;
}

/**
 * 金額を数値として取り出す（建値の「◯◯万」換算に使う）。
 * 数字1つとして読めなければ null。「1860/1760」のように2つ並ぶ値は
 * 1つの数値にできないので null になる。
 */
export function parsePriceAmount(raw: unknown): number | null {
  const s = normalizePriceText(raw).replace(/,/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
