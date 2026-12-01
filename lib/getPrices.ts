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
  /** 「税区分」が「税抜」のとき false。空欄・列が無いときは税込として扱う */
  taxIncluded: boolean;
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
      // 「税抜」と書いてあるときだけ税抜。空欄・列が無いシートは従来どおり税込。
      // 既定を税込にしておくと、列を足す前と後で表示が変わらない。
      taxIncluded: !get(cols, iTax).includes('税抜'),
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
 * 買取価格の欄は数字とは限らない。「調整中」「要問合せ」など、
 * そのまま画面に出したい文字が入る。数字として読めれば金額を、
 * 読めなければ null を返す（呼び出し側が文字として出す）。
 *
 * 手で打つ欄なので揺れる。全角数字・カンマ・「円」「¥」・空白は
 * 取り除いてから判定し、「1,000」「１０００」「850円」も金額として扱う。
 *
 * 判定は Number() ではなく数字の形そのもので行う。Number() は
 * 「-50」「1e3」「0x10」「+850」まで数値として受けてしまい、
 * 買取価格に「-50円/kg」と自信を持って出てしまう。
 * 形に合わないものは null にして、打った文字をそのまま画面に出す。
 * そうすればクライアント自身が打ち間違いに気づける（0 に丸めると静かに別の値になる）。
 *
 * 空欄は金額0ではないので null（＝未設定）にする。0 と打ったときだけ 0 を返す。
 */
export function parsePriceAmount(raw: unknown): number | null {
  // 控え（prices.json）を手で直して数値が入ることがあるため、文字列に寄せてから扱う。
  const s = String(raw ?? '')
    .normalize('NFKC')
    .replace(/[,\s¥円]/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
