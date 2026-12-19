import { useEffect, useRef, useState } from 'react';
import { duePrayer } from '../lib/reading';
import type { Prayer } from '../lib/models';
import { useClientInit } from './useAppServices';

export const PrayerCountdown = ({ prayerTimes }: { prayerTimes: Prayer }) => {
  const [nextPrayer, setNextPrayer] = useState<{ name: string; remaining: string } | null>(null);
  const [adhanEnabled, setAdhanEnabled] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useClientInit(() => {
    setAdhanEnabled(localStorage.getItem('adhan_enabled') === '1');
    audioRef.current = new Audio('https://media.assabile.com/assabile/adhan_3435370/02f1bec971bb.mp3');
  });

  const toggleAdhan = () => {
    const newState = !adhanEnabled;
    setAdhanEnabled(newState);
    localStorage.setItem('adhan_enabled', newState ? '1' : '0');
    if (newState) {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission();
      }
      if (audioRef.current) {
        audioRef.current.load();
      }
    }
  };

  useEffect(() => {
    if (!prayerTimes) return;

    let previous = Date.now() - 1000;
    const calculate = () => {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const currentSeconds = now.getSeconds();

      const timings = [
        { name: 'الفجر', time: prayerTimes.timings.Fajr },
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

      const due = duePrayer(timings, previous, now.getTime());
      previous = now.getTime();
      if (due && localStorage.getItem('adhan_enabled') === '1') {
        if (audioRef.current) audioRef.current.play().catch(e => console.error(e));
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          const title = 'حَيَّ عَلَى الصَّلَاةِ';
          const options = { body: 'حان الآن موعد صلاة ' + due.name, icon: '/icon.png', dir: 'rtl' as const };
          try { new Notification(title, options); }
          catch {
            if ('serviceWorker' in navigator) {
              void navigator.serviceWorker.ready.then(reg => reg.showNotification(title, options));
            }
          }
        }
      }
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [prayerTimes]);

  if (!nextPrayer) return null;

  return (
    <div className="bg-gradient-to-l from-teal-600 to-emerald-500 text-white p-6 rounded-3xl shadow-xl mb-8 flex flex-col items-center justify-center transform transition hover:scale-[1.01] relative">
      <button
        onClick={toggleAdhan}
        className={`absolute top-4 left-4 p-2 rounded-full backdrop-blur-md border transition-all ${adhanEnabled ? 'bg-emerald-400/30 border-emerald-300/50' : 'bg-black/10 border-white/10 opacity-70 hover:opacity-100'}`}
        title={adhanEnabled ? 'إيقاف تنبيه الأذان' : 'تفعيل تنبيه الأذان'}
      >
        <span className="text-xl">{adhanEnabled ? '🔔' : '🔕'}</span>
      </button>
      <p className="text-xl md:text-2xl opacity-90 mb-2 font-semibold text-teal-50">متبقي على صلاة {nextPrayer.name}</p>
      <p className="text-5xl md:text-7xl font-bold font-mono tracking-widest dir-ltr drop-shadow-md">{nextPrayer.remaining}</p>
    </div>
  );
};
