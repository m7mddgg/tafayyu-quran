"use client";
import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useAppContext } from './context/AppContext';
import PrayerCountdown from '../components/PrayerCountdown';

export default function Home() {
  const { theme, setTheme, dailyStreak, hijriDate } = useAppContext();
  const [prayerTimes, setPrayerTimes] = useState<any | null>(null);
  const [prayerLocation, setPrayerLocation] = useState<string | null>(null);
  
  const [khatmahGoal, setKhatmahGoal] = useState<number | null>(null);
  const [khatmahStartDate, setKhatmahStartDate] = useState<string | null>(null);
  const [readPages, setReadPages] = useState<number[]>([]);

  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallPrompt, setShowInstallPrompt] = useState(false);

  useEffect(() => {
    // PWA handler
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      const hasDismissed = localStorage.getItem('quran_install_dismissed');
      if (!hasDismissed) {
        setShowInstallPrompt(true);
      }
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Load Khatmah Status
    const savedKhatmahGoal = localStorage.getItem('khatmahGoal');
    const savedKhatmahStart = localStorage.getItem('khatmahStartDate');
    const savedReadPages = localStorage.getItem('readPages');
    if (savedKhatmahGoal) setKhatmahGoal(Number(savedKhatmahGoal));
    if (savedKhatmahStart) setKhatmahStartDate(savedKhatmahStart);
    if (savedReadPages) setReadPages(JSON.parse(savedReadPages));

    // Get Prayer Times
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const date = new Date();
          const dStr = `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;
          axios.get(`https://api.aladhan.com/v1/timings/${dStr}?latitude=${lat}&longitude=${lng}&method=4`)
            .then(res => {
              setPrayerTimes(res.data.data);
              setPrayerLocation("موقعك الحالي");
            })
            .catch(err => console.error(err));
        },
        (error) => {
          console.error("Location error", error);
        }
      );
    }
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setShowInstallPrompt(false);
    setDeferredPrompt(null);
  };

  return (
    <div className="container mx-auto p-4 md:p-8 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-8 bg-white/70 dark:bg-gray-800/70 p-4 rounded-3xl shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-3">
          <img src="/icon.png" alt="Logo" className="w-10 h-10 md:w-12 md:h-12 rounded-xl shadow-sm" />
          <div>
            <h1 className="text-2xl font-bold text-emerald-800 dark:text-emerald-400 font-quran tracking-wide">تفيُّؤ</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">{hijriDate}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {['light', 'dark', 'sepia'].map(t => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={`w-8 h-8 rounded-full shadow-md transition-transform ${theme === t ? 'ring-2 ring-offset-2 ring-emerald-500 scale-110' : 'hover:scale-105'}`}
              style={{
                backgroundColor: t === 'light' ? '#f8fafc' : t === 'dark' ? '#1e293b' : '#fef3c7',
                border: '1px solid #e2e8f0'
              }}
              title={t}
            />
          ))}
        </div>
      </div>

      {showInstallPrompt && (
        <div className="bg-emerald-50 dark:bg-emerald-900/30 p-4 rounded-2xl shadow-sm mb-6 flex items-center justify-between border border-emerald-100 dark:border-emerald-800">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📱</span>
            <div>
              <p className="font-bold text-emerald-800 dark:text-emerald-300">أضف التطبيق لشاشتك</p>
              <p className="text-xs text-gray-600 dark:text-gray-400">لتجربة أسرع وبدون إنترنت</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleInstallClick} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-md hover:bg-emerald-700">تثبيت</button>
            <button onClick={() => { setShowInstallPrompt(false); localStorage.setItem('quran_install_dismissed', '1'); }} className="text-gray-500 text-sm px-2">إلغاء</button>
          </div>
        </div>
      )}

      {/* Streak */}
      <div className="bg-white/80 dark:bg-gray-800/80 p-5 rounded-[2rem] shadow-sm mb-6 border border-gray-100 dark:border-gray-700 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="bg-amber-100 dark:bg-amber-900/40 p-3 rounded-2xl text-amber-600 dark:text-amber-400 text-2xl shadow-inner">
            🔥
          </div>
          <div>
            <h3 className="font-bold text-gray-800 dark:text-gray-200">الاستمرارية</h3>
            <p className="text-sm text-gray-500">استمرارك في تصفح التطبيق يومياً</p>
          </div>
        </div>
        <div className="text-center">
          <span className="block text-3xl font-black text-amber-500">{dailyStreak}</span>
          <span className="text-xs text-gray-500">أيام</span>
        </div>
      </div>

      {/* Prayer Countdown */}
      {prayerTimes && <PrayerCountdown prayerTimes={prayerTimes} />}

      {/* Quick Access Grid */}
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4 px-2">الوصول السريع</h2>
      <div className="grid grid-cols-2 gap-4 mb-8">
        <Link href="/quran" className="bg-white/80 dark:bg-gray-800/80 p-5 rounded-3xl shadow-sm border border-emerald-50 dark:border-gray-700 flex flex-col items-center justify-center gap-3 transition-transform hover:scale-105 hover:shadow-md">
          <span className="text-4xl">📖</span>
          <span className="font-bold text-gray-700 dark:text-gray-300">المصحف الشريف</span>
        </Link>
        <Link href="/adhkar" className="bg-white/80 dark:bg-gray-800/80 p-5 rounded-3xl shadow-sm border border-emerald-50 dark:border-gray-700 flex flex-col items-center justify-center gap-3 transition-transform hover:scale-105 hover:shadow-md">
          <span className="text-4xl">📿</span>
          <span className="font-bold text-gray-700 dark:text-gray-300">الأذكار والتسبيح</span>
        </Link>
        <Link href="/hifz" className="bg-white/80 dark:bg-gray-800/80 p-5 rounded-3xl shadow-sm border border-emerald-50 dark:border-gray-700 flex flex-col items-center justify-center gap-3 transition-transform hover:scale-105 hover:shadow-md">
          <span className="text-4xl">🎙️</span>
          <span className="font-bold text-gray-700 dark:text-gray-300">تسميع الحفظ</span>
        </Link>
        <Link href="/more" className="bg-white/80 dark:bg-gray-800/80 p-5 rounded-3xl shadow-sm border border-emerald-50 dark:border-gray-700 flex flex-col items-center justify-center gap-3 transition-transform hover:scale-105 hover:shadow-md">
          <span className="text-4xl">🧭</span>
          <span className="font-bold text-gray-700 dark:text-gray-300">القبلة والمزيد</span>
        </Link>
      </div>

      {/* Khatmah Summary */}
      {khatmahGoal && (
        <div className="bg-emerald-50/80 dark:bg-emerald-900/20 p-5 rounded-[2rem] shadow-sm border border-emerald-100 dark:border-emerald-800 backdrop-blur-md">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-emerald-800 dark:text-emerald-400">متابعة الختمة</h3>
            <Link href="/quran" className="text-sm text-emerald-600 hover:underline">متابعة القراءة</Link>
          </div>
          <div className="w-full bg-emerald-200 dark:bg-gray-700 rounded-full h-3 mb-2 overflow-hidden shadow-inner">
            <div className="bg-emerald-500 h-3 rounded-full transition-all duration-1000 ease-out" style={{ width: `${Math.min((readPages.length / 604) * 100, 100)}%` }}></div>
          </div>
          <p className="text-xs text-gray-500 text-left">{readPages.length} من 604 صفحة</p>
        </div>
      )}
    </div>
  );
}
