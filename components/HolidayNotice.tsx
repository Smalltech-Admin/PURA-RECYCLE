import { AppImage as Image } from '@/components/AppImage';

/**
 * 年末年始の営業時間のお知らせ（クライアントから受け取った掲示）。
 *
 * 掲示している内容:
 *   年内最終営業 2026-12-30（水）17時まで
 *   休業         2026-12-31（木）〜 2027-01-04（月）
 *   通常営業再開 2027-01-05（火）AM8:30
 *
 * 【取り下げ】2027-01-05 を過ぎたら、この部品と app/page.tsx の呼び出し
 * （モバイル用・PC用の2箇所）、画像、TodayCalendar の SPECIAL_DAYS を消す。
 *
 * 【必ず対で直す】休業日は components/TodayCalendar.tsx の SPECIAL_DAYS が
 * 同じ内容を持っている。片方だけ直すと、この掲示では休みなのに
 * カレンダーが「営業中」と出る。閉まっているヤードへ来てしまうので、
 * 掲示を差し替えるときは必ず両方を直す。
 */
export function HolidayNotice() {
  return (
    <Image
      src="/images/notice-nenmatsu-nenshi-2026.jpg"
      alt="年末年始の営業時間のお知らせ。年内最終営業は12月30日（水）17時まで。12月31日から1月4日まで休業し、1月5日（火）AM8:30から通常営業します。"
      width={1448}
      height={1086}
      className="w-full h-auto border border-gray-300"
    />
  );
}
