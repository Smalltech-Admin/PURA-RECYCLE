'use client';

import { useEffect, useState } from 'react';

/**
 * 通常とちがう日（年末年始など）。鍵は JST の日付。
 *
 * 【必ず対で直す】トップページに出している掲示
 * （components/HolidayNotice.tsx）と同じ内容にする。
 * 片方だけ直すと、掲示では休みなのにここが「営業中」と出る。
 * 利用者は閉まっているヤードへ来てしまう。
 *
 * 期間を過ぎたら消す。残しても日付が当たらないので害は無いが、
 * 次の年末年始に古い日付が紛れる。
 */
const SPECIAL_DAYS: Record<string, { closed?: true; closeAt?: number }> = {
  '2026-12-30': { closeAt: 17 * 60 }, // 年内最終営業。17時まで
  '2026-12-31': { closed: true },
  '2027-01-01': { closed: true },
  '2027-01-02': { closed: true },
  '2027-01-03': { closed: true },
  '2027-01-04': { closed: true },
};

const OPEN_FROM = 8 * 60 + 30;
const OPEN_UNTIL = 19 * 60;

/** その端末の暦での YYYY-MM-DD。営業時間の判定と同じ基準で日付を取る。 */
function localYmd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function TodayCalendar() {
  const [now, setNow] = useState<Date | null>(null);

  // 静的書き出しのため、HTML はビルド時刻で焼かれてしまう。現在時刻は
  // 描画後にブラウザで入れる（そうしないと利用者には古い日付が出る）。
  // この型は React の案内どおりだが、新しい ESLint が一律で咎めるため個別に外す。
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
  }, []);

  if (!now) return null;

  const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
  const dateStr = `${now.getMonth() + 1}/${now.getDate()}(${weekdays[now.getDay()]})`;
  const totalMin = now.getHours() * 60 + now.getMinutes();

  // 休業日は時刻を見るまでもなく閉まっている。
  // 年内最終営業のように閉める時刻が早い日は、その時刻で切る。
  const special = SPECIAL_DAYS[localYmd(now)];
  const isHoliday = special?.closed === true;
  const closeAt = special?.closeAt ?? OPEN_UNTIL;
  const isOpen = !isHoliday && totalMin >= OPEN_FROM && totalMin < closeAt;

  const status = isHoliday ? '休業日' : isOpen ? '営業中' : '営業時間外';
  const statusColor = isHoliday
    ? 'text-red-600'
    : isOpen
      ? 'text-green-600'
      : 'text-gray-400';

  return (
    <div className="border-4 border-black bg-white h-full grid grid-cols-2 md:grid-cols-1">
      {/* 左(スマホ)/上(PC): 営業時間 */}
      <div className="flex flex-col items-center justify-center text-center px-1 py-2 border-r-4 border-black md:border-r-0 md:border-b-4">
        <p className="text-xl md:text-xl font-bold text-gray-700 leading-tight">営業時間</p>
        <p className="text-xl md:text-2xl font-black text-gray-800 leading-tight mt-1 whitespace-nowrap tracking-tighter">AM8:30〜PM7:00</p>
      </div>
      {/* 右(スマホ)/下(PC): 日にち + 営業中 */}
      <div className="flex flex-col items-center justify-center text-center px-1 py-2">
        <p className="text-xl md:text-xl font-bold text-gray-800 leading-tight whitespace-nowrap tracking-tighter">{dateStr}</p>
        <p className={`text-xl md:text-2xl font-black leading-tight mt-1 whitespace-nowrap ${statusColor}`}>{status}</p>
      </div>
    </div>
  );
}
