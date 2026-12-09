import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRODUCTS, type Product } from './products';
import { findRow, isVisibleItem, sameItemName, type PriceItem } from './getPrices';

/**
 * ビルド時に「ページを作る品目」を決める。
 *
 * 画面はスプレッドシートをブラウザで直接読むので、シートで非表示にすれば
 * 一覧からはすぐ消える。しかし品目ページとサイトマップはビルド時に作られ、
 * そのときシートは見えていなかった。そのため、非表示にした品目のページが
 * URLを直接開くと見え、サイトマップにも載り続けていた
 * （2026-12-08 時点で非表示4件・シートに行が無い2件の計6本）。
 *
 * ここでは public/data/prices.json（日次で更新される控え）を読み、
 * 買取一覧と同じ判定（isVisibleItem）と同じ突合（findRow）で絞る。これで
 * 「一覧に出ている品目にだけページがある」状態になる。
 *
 * 反映は即時ではない。シートを直してから、日次ワークフローが控えを
 * コミットしてデプロイを呼ぶまでは、前のページが残る。
 * 一覧・サイドバー・トップページ上部は即時に反映される。
 *
 * このファイルは Node でしか動かない（fs を読む）。クライアント部品から
 * import するとビルドが「Can't resolve 'fs'」で落ちる。それが気づく手段なので、
 * import するのは app/sitemap.ts と app/nonmetal/[id]/page.tsx の
 * generateStaticParams だけに限る。
 */

const SNAPSHOT_PATH = 'public/data/prices.json';

/**
 * lib/products.ts にあるが、シートに行が無いことを承知している品目。
 *
 * ここに無い品目が当たらなくなったら、ビルドを落とす。
 * シートで「非表示にする」のは設定なので静かに消してよいが、
 * 品目名の改名・打ち間違い・列のずれで当たらなくなるのは事故で、
 * 黙って消すとインデックス済みのURLが一斉に404になる。
 *
 * 2026-12-08 時点の2件は、どちらも他の品目と内容が重なる重複ページだった
 * （並銅＝並銅A/並銅B、雑品＝雑品（㎏））。
 *
 * シートから行を消して品目を取り下げたいときは、ここに足す。
 * ふだんの取り下げは「非表示にする」を使う（コードを触らずに済む）。
 */
const KNOWN_MISSING = ['並銅', '雑品'];

function readSnapshot(): PriceItem[] {
  const path = join(process.cwd(), SNAPSHOT_PATH);
  let items: unknown;
  try {
    items = (JSON.parse(readFileSync(path, 'utf-8')) as { items?: unknown }).items;
  } catch (e) {
    // 控えはリポジトリに入っている。読めないのは設定の問題ではなく壊れている。
    // 推測で全件公開すると、非表示にした品目が黙って戻るので落とす。
    throw new Error(
      `${SNAPSHOT_PATH} を読めませんでした。品目ページとサイトマップを作れません。` +
        `node scripts/snapshot-sheets.mjs で作り直してください。（${String(e)}）`
    );
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error(
      `${SNAPSHOT_PATH} に品目がありません。品目ページとサイトマップを作れません。` +
        'node scripts/snapshot-sheets.mjs で作り直してください。'
    );
  }

  // 形を確かめる。hidden が真偽値でなくなると（例: 文字列の「非表示」）
  // !row.hidden が常に偽になり、非表示にした品目が黙って全部戻る。
  const bad = items.findIndex(
    (i) =>
      typeof (i as PriceItem)?.subcategory !== 'string' ||
      typeof (i as PriceItem)?.hidden !== 'boolean'
  );
  if (bad >= 0) {
    throw new Error(
      `${SNAPSHOT_PATH} の ${bad + 1}件目の形が想定と違います` +
        `（品目名は文字列・非表示は真偽値）。scripts/snapshot-sheets.mjs を確認してください。`
    );
  }

  return items as PriceItem[];
}

function compute(): Product[] {
  const items = readSnapshot();

  // 除外の理由を分ける。「非表示にした」（設定）と「行が当たらない」（事故）は別。
  const hidden = PRODUCTS.filter((p) => findRow(items, p.name)?.hidden).map((p) => p.name);
  const noRow = PRODUCTS.filter((p) => findRow(items, p.name) === undefined).map((p) => p.name);
  const noProduct = items
    .map((i) => i.subcategory)
    .filter((name) => name && !PRODUCTS.some((p) => sameItemName(p.name, name)));

  // シートの列が壊れたときの歯止め。
  // 「品目名」の見出しを変えると、控えを作る側（scripts/snapshot-sheets.mjs）は
  // 列を見つけられず、件数は揃っているのに品目名が空の控えを書く。
  // そのまま進むと1件も対応づかず、品目ページを全部消して
  // サイトマップを固定ページ6本だけにしてしまう。エラーも出ないので気づけない。
  if (noRow.length === PRODUCTS.length) {
    throw new Error(
      `${SNAPSHOT_PATH} の品目名が lib/products.ts のどれとも一致しません（控えは${items.length}件）。` +
        'スプレッドシートの「品目名」列の見出しが変わっていないか確認してください。' +
        'このまま進めると品目ページを全部消してしまうため止めます。'
    );
  }

  // 承知していない品目が当たらなくなったら落とす。
  // 落ちても前回のデプロイが残るだけなので、黙って404を増やすより安全。
  const unexpected = noRow.filter((name) => !KNOWN_MISSING.includes(name));
  if (unexpected.length > 0) {
    throw new Error(
      `シートに行が無い品目が増えています: ${unexpected.join('・')}。` +
        'スプレッドシートの品目名の改名・打ち間違い・行の削除が疑われます。' +
        'そのまま公開するとこの品目のページが404になり、検索結果からも消えます。' +
        '意図した取り下げなら lib/publishedProducts.ts の KNOWN_MISSING に足してください' +
        '（ふだんの取り下げは「非表示にする」を使います）。'
    );
  }

  const published = PRODUCTS.filter((p) => isVisibleItem(findRow(items, p.name)));

  console.log(`[products] ページを作る品目: ${published.length}件 / 全${PRODUCTS.length}件`);
  if (hidden.length) console.log(`[products] シートで非表示: ${hidden.join('・')}`);
  if (noRow.length) console.log(`[products] シートに行が無い（承知のうえ）: ${noRow.join('・')}`);
  if (noProduct.length) {
    console.log(
      `[products] シートにあるが lib/products.ts に無い: ${noProduct.join('・')}` +
        '（この行の設定は画面に効かない）'
    );
  }

  return published;
}

// sitemap と generateStaticParams の両方から呼ばれる。
// 読み直しとログの二重出力を避ける（警告を読みやすくする）。
let cached: Product[] | null = null;

export function getPublishedProducts(): Product[] {
  if (cached === null) cached = compute();
  return cached;
}
