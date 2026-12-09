import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PRODUCTS, type Product } from './products';
import { isVisibleItem, type PriceItem } from './getPrices';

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
 * 買取一覧と同じ判定（isVisibleItem）で絞る。これで
 * 「一覧に出ている品目にだけページがある」状態になる。
 *
 * 反映は即時ではない。シートを直してから、日次ワークフローが控えを
 * コミットしてデプロイを呼ぶまで（最大およそ1日）は、前のページが残る。
 * 一覧・サイドバー・トップページ上部は即時に反映される。
 *
 * このファイルは Node でしか動かない（fs を読む）。クライアント部品から
 * import するとビルドが「Can't resolve 'fs'」で落ちる。それが気づく手段なので、
 * import するのは app/sitemap.ts と app/nonmetal/[id]/page.tsx の
 * generateStaticParams だけに限る。
 */

const SNAPSHOT_PATH = 'public/data/prices.json';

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
  return items as PriceItem[];
}

export function getPublishedProducts(): Product[] {
  const items = readSnapshot();
  const rowOf = (name: string) => items.find((i) => i.subcategory === name);

  const published = PRODUCTS.filter((p) => isVisibleItem(rowOf(p.name)));

  // 除外の理由を分けて出す。「非表示にした」と「シートに行が無い」は別のことで、
  // 後者はシートの操作では直せない（品目名の打ち間違い・改名でも起きる）。
  const hidden = PRODUCTS.filter((p) => rowOf(p.name)?.hidden).map((p) => p.name);
  const noRow = PRODUCTS.filter((p) => rowOf(p.name) === undefined).map((p) => p.name);
  const noProduct = items
    .map((i) => i.subcategory)
    .filter((name) => name && !PRODUCTS.some((p) => p.name === name));

  console.log(`[products] ページを作る品目: ${published.length}件 / 全${PRODUCTS.length}件`);
  if (hidden.length) console.log(`[products] シートで非表示: ${hidden.join('・')}`);
  if (noRow.length) {
    console.log(
      `[products] シートに行が無いため除外: ${noRow.join('・')}` +
        '（lib/products.ts にあってシートに無い。品目名の改名・打ち間違いでも起きる）'
    );
  }
  if (noProduct.length) {
    console.log(
      `[products] シートにあるが lib/products.ts に無い: ${noProduct.join('・')}` +
        '（この行の設定は画面に効かない）'
    );
  }

  return published;
}
