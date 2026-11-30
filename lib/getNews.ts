import { createSheetSource } from './sheetSource';

export type NewsItem = {
  date: string;
  title: string;
  category: string;
};

const NEWS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/1EG3IdHz6IAUb7Qb75Dn0SspXoLAEWpOSqc_XqGf_IPk/export?format=csv&gid=1149519436';

// CSVの1行を列に分ける。引用符の中のカンマや改行を正しく扱う。
// 単純な split(',') だと、お知らせ本文に半角カンマを書いた時点で
// 列がずれて、本文が途中で切れたり分類に紛れ込んだりする。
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

function parseNewsCSV(text: string): NewsItem[] {
  const lines = text.trim().split('\n').slice(1);
  return lines
    .map((line) => {
      const cols = parseCSVLine(line);
      return {
        date: cols[0] || '',
        title: cols[1] || '',
        category: cols[2] || '',
      };
    })
    .filter((item) => item.date && item.title);
}

export const subscribeNews = createSheetSource<NewsItem>({
  storeKey: '__puraRecycleNews',
  liveUrl: NEWS_CSV_URL,
  snapshotPath: '/data/news.json',
  parse: parseNewsCSV,
});
