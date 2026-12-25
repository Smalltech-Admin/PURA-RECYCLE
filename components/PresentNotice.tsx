import { AppImage as Image } from '@/components/AppImage';

/**
 * クリスマス・年末のプレゼント企画の掲示（クライアントから受け取った画像）。
 *
 * 掲示している内容:
 *   期間   2026-12-25（金）〜 2026-12-30（水）
 *   内容   ご来店のお客様に「柳月 三方六 チョコレート味」をお一人様1個
 *   注意   なくなり次第終了
 *
 * 【取り下げ】2026-12-30 を過ぎたら（12-31 以降）、この部品と
 * app/page.tsx の呼び出し（モバイル用・PC用の2箇所）、
 * public/images/notice-present-2026.jpg を消す。
 * 期間が過ぎた案内を出したままにすると、来店されたお客様に渡すものが無い。
 *
 * 年末年始の休業の掲示（components/HolidayNotice.tsx）は 2027-01-05 までなので、
 * 取り下げる日が違う。まとめて消さないこと。
 */
export function PresentNotice() {
  return (
    <Image
      src="/images/notice-present-2026.jpg"
      alt="クリスマス＆年末プレゼントのお知らせ。12月25日から12月30日まで、ご来店のお客様に柳月の三方六チョコレート味をお一人様1個プレゼントします。なくなり次第終了です。"
      width={1254}
      height={1254}
      className="w-full h-auto border border-gray-300"
    />
  );
}
