/**
 * 買取価格のスナップショット
 *
 * スプレッドシートの内容を public/data/prices.json に写す。
 * 画面は普段スプレッドシートを直接読む（最新が出る）が、応答が遅い日や
 * 届かない日に、この控えを出して空白を避ける。
 *
 * 経緯（2026-10-06）: 画面の部品ごとに同じCSVを取りに行っており、
 * トップページでは同一URLへの要求が5本同時に飛んで、遅いもので12.5秒かかっていた。
 * 取得を1回にまとめたうえで、保険としてこの控えを用意した。
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SHEET = '1EG3IdHz6IAUb7Qb75Dn0SspXoLAEWpOSqc_XqGf_IPk';
const PRICES_PATH = resolve(__dirname, '../public/data/prices.json');
const NEWS_PATH = resolve(__dirname, '../public/data/news.json');

const CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET}/export?format=csv`;
const NEWS_CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET}/export?format=csv&gid=1149519436`;

/**
 * 中身が変わっていなければ書かない。
 *
 * 毎回 fetchedAt だけを書き換えていると、ファイルは走るたびに必ず変わる。
 * このスクリプトは1日4回走るので、「控えが変わった回だけコミットする」判定が
 * 常に真になり、中身が同じまま毎日4回デプロイすることになる。
 *
 * そのため fetchedAt は「最後に取りに行った時刻」ではなく
 * 「最後に中身が変わった時刻」を持つ。どこからも読んでいない値なので、
 * 画面への影響は無い。
 */
function writeIfChanged(path, items, label) {
  let prev = null;
  try {
    prev = JSON.parse(readFileSync(path, 'utf-8')).items;
  } catch {
    // まだ無い・壊れている。そのまま書く。
  }
  if (prev && JSON.stringify(prev) === JSON.stringify(items)) {
    console.log(`${label} は前回と同じでした (${items.length}件)。控えはそのままにします。`);
    return;
  }
  writeFileSync(
    path,
    JSON.stringify({ fetchedAt: new Date().toISOString(), items }, null, 2),
    'utf-8'
  );
  console.log(`${label} を更新しました (${items.length}件)`);
}

function parseCSVLine(line) {
  const result = [];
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

async function main() {
  const res = await fetch(CSV_URL);
  if (!res.ok) {
    console.error(`スプレッドシートの取得に失敗しました (HTTP ${res.status})`);
    process.exit(1);
  }

  const lines = (await res.text()).trim().split('\n');
  if (lines.length < 2) {
    console.error('スプレッドシートに行がありません。既存の控えを残します。');
    process.exit(1);
  }

  // 見出しは日本語に変えたが、英語のままのシートでも読めるよう両方を見る。
  const header = parseCSVLine(lines[0]).map((h) => h.trim());
  const find = (...names) => {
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
  // 見出しの言い回しが変わっても読めるよう、この3つは語を含むかで探す。
  const iHidden = header.findIndex((h) => h.includes('非表示'));
  const iTop = header.findIndex((h) => h.includes('トップ'));
  const iSidebar = header.findIndex((h) => h.includes('サイドバー'));
  const iTax = header.findIndex((h) => h.includes('税'));
  const get = (cols, i) => (i >= 0 ? cols[i] || '' : '');

  const items = lines.slice(1).map((line) => {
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
      sidebar:
        iSidebar >= 0
          ? get(cols, iSidebar).trim() === '表示'
          : get(cols, iCat).trim() === '主力',
      // シートの値をそのまま持つ。空欄なら画面にも出さない。
      tax: get(cols, iTax).trim(),
    };
  });

  if (items.length === 0) {
    console.error('品目が0件でした。既存の控えを残します。');
    process.exit(1);
  }

  writeIfChanged(PRICES_PATH, items, 'prices.json');

  await snapshotNews();
}

// お知らせ。取得できなくても買取価格の控えは残す。
async function snapshotNews() {
  const res = await fetch(NEWS_CSV_URL);
  if (!res.ok) {
    console.error(`お知らせの取得に失敗しました (HTTP ${res.status})`);
    return;
  }
  const lines = (await res.text()).trim().split('\n').slice(1);
  const items = lines
    .map((line) => {
      // 単純な split(',') だと本文の半角カンマで列がずれる
      const cols = parseCSVLine(line);
      return { date: cols[0] || '', title: cols[1] || '', category: cols[2] || '' };
    })
    .filter((item) => item.date && item.title);

  if (items.length === 0) {
    console.error('お知らせが0件でした。既存の控えを残します。');
    return;
  }

  writeIfChanged(NEWS_PATH, items, 'news.json');
}

main().catch((e) => {
  console.error('致命的エラー:', e);
  process.exit(1);
});
