"use client";
import { useState, useEffect } from 'react';

export default function PrayerCountdown({ prayerTimes }: { prayerTimes: any }) {
  const [nextPrayer, setNextPrayer] = useState<{ name: string; remaining: string } | null>(null);

  useEffect(() => {
    if (!prayerTimes) return;
    
    const calculate = () => {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const currentSeconds = now.getSeconds();
      
      const timings = [
        { name: 'الفجر', time: prayerTimes.timings.Fajr },
        { name: 'الشروق', time: prayerTimes.timings.Sunrise },
        { name: 'الظهر', time: prayerTimes.timings.Dhuhr },
        { name: 'العصر', time: prayerTimes.timings.Asr },
        { name: 'المغرب', time: prayerTimes.timings.Maghrib },
        { name: 'العشاء', time: prayerTimes.timings.Isha },
      ];

      let next = null;
      for (const p of timings) {
        const cleanTime = p.time.split(' ')[0];
        const [h, m] = cleanTime.split(':').map(Number);
        const pMinutes = h * 60 + m;
        if (pMinutes > currentMinutes || (pMinutes === currentMinutes && currentSeconds === 0)) {
          next = { ...p, pMinutes };
          break;
        }
      }

      if (!next) {
        const cleanTime = timings[0].time.split(' ')[0];
        const [h, m] = cleanTime.split(':').map(Number);
        next = { ...timings[0], pMinutes: h * 60 + m + 24 * 60 };
      }

      const diffSeconds = (next.pMinutes * 60) - (currentMinutes * 60 + currentSeconds);
      const hrs = Math.floor(diffSeconds / 3600);
      const mins = Math.floor((diffSeconds % 3600) / 60);
      const secs = diffSeconds % 60;

      const remainingStr = `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
      setNextPrayer({ name: next.name, remaining: remainingStr });
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [prayerTimes]);

  if (!nextPrayer) return null;

  return (
    <div className="bg-gradient-to-l from-emerald-600 to-teal-500 text-white p-6 rounded-[2rem] shadow-xl mb-8 flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-lg">
      <div className="absolute top-0 left-0 w-full h-full bg-white/10 opacity-50 pointer-events-none mix-blend-overlay"></div>
      <p className="text-lg md:text-xl opacity-90 mb-1 font-medium text-emerald-50">متبقي على صلاة {nextPrayer.name}</p>
      <p className="text-5xl md:text-6xl font-bold font-mono tracking-wider dir-ltr drop-shadow-lg">{nextPrayer.remaining}</p>
    </div>
  );
}
