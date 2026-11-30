'use client';

import { useEffect, useState } from 'react';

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
  const isOpen = totalMin >= 8 * 60 + 30 && totalMin < 19 * 60;
  const status = isOpen ? '営業中' : '営業時間外';
  const statusColor = isOpen ? 'text-green-600' : 'text-gray-400';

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
