"use client";
import React, { createContext, useContext, useState, useEffect } from 'react';
import { requestForToken, onMessageListener, db } from '../../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export const RECITERS = [
  { id: 'yasser', name: 'ياسر الدوسري', url: 'https://server11.mp3quran.net/yasser' },
  { id: 'mishary', name: 'مشاري العفاسي', url: 'https://server8.mp3quran.net/afs' },
  { id: 'abdulbasit', name: 'عبد الباسط عبد الصمد', url: 'https://server7.mp3quran.net/basit' },
  { id: 'maher', name: 'ماهر المعيقلي', url: 'https://server12.mp3quran.net/maher' },
  { id: 'husary', name: 'محمود خليل الحصري', url: 'https://server13.mp3quran.net/husr' },
  { id: 'nuainy', name: 'أحمد نعينع', url: 'https://server11.mp3quran.net/ahmad_nu' },
];

type AppContextType = {
  theme: string;
  setTheme: (t: string) => void;
  selectedReciter: typeof RECITERS[0];
  setSelectedReciter: (r: typeof RECITERS[0]) => void;
  playingAudioSurah: number | null;
  setPlayingAudioSurah: (id: number | null) => void;
  audioPlayerRef: React.RefObject<HTMLAudioElement | null>;
  dailyStreak: number;
  hijriDate: string;
};

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState('light');
  const [selectedReciter, setSelectedReciterState] = useState(RECITERS[0]);
  const [playingAudioSurah, setPlayingAudioSurah] = useState<number | null>(null);
  const audioPlayerRef = React.useRef<HTMLAudioElement | null>(null);
  const [dailyStreak, setDailyStreak] = useState(0);
  const [hijriDate, setHijriDate] = useState('');

  // Setup Firebase Messaging
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      requestForToken().then((token) => {
        if (token) {
          try {
            const userRef = doc(db, 'users', token);
            setDoc(userRef, {
              token: token,
              lastActive: serverTimestamp(),
            }, { merge: true });
          } catch (e) {
            console.error("Error saving token to Firestore", e);
          }
        }
      });
      
      onMessageListener().then((payload: any) => {
        if (Notification.permission === 'granted') {
          new Notification(payload?.notification?.title || 'تفيُّؤ', {
            body: payload?.notification?.body || 'لديك إشعار جديد.',
            icon: '/icon.png',
            dir: 'rtl'
          });
        }
      }).catch(err => console.log('failed: ', err));
    }
  }, []);

  useEffect(() => {
    const savedReciter = localStorage.getItem('reciter_id');
    if (savedReciter) {
      const reciter = RECITERS.find(r => r.id === savedReciter);
      if (reciter) setSelectedReciterState(reciter);
    }

    const savedTheme = localStorage.getItem('quran_theme') || 'light';
    setThemeState(savedTheme);
    applyTheme(savedTheme);

    try {
      const lastVisit = localStorage.getItem('quran_last_visit');
      const currentStreak = parseInt(localStorage.getItem('quran_streak') || '0');
      const today = new Date().toDateString();
      
      if (lastVisit) {
        if (lastVisit === today) {
          setDailyStreak(currentStreak || 1);
        } else {
          const lastVisitDate = new Date(lastVisit);
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          
          if (lastVisitDate.toDateString() === yesterday.toDateString()) {
            setDailyStreak(currentStreak + 1);
            localStorage.setItem('quran_streak', (currentStreak + 1).toString());
          } else {
            setDailyStreak(1);
            localStorage.setItem('quran_streak', '1');
          }
        }
      } else {
        setDailyStreak(1);
        localStorage.setItem('quran_streak', '1');
      }
      localStorage.setItem('quran_last_visit', today);
    } catch(e) { console.error(e) }

    const date = new Date();
    const formattedDate = `${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}`;
    fetch(`https://api.aladhan.com/v1/gToH/${formattedDate}`)
      .then(res => res.json())
      .then(res => {
        if (res.data && res.data.hijri) {
          const h = res.data.hijri;
          setHijriDate(`${h.day} ${h.month.ar} ${h.year} هـ`);
        }
      })
      .catch(console.error);
  }, []);

  const applyTheme = (newTheme: string) => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark', 'theme-sepia');
      if (newTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else if (newTheme === 'sepia') {
        document.documentElement.classList.add('theme-sepia');
      }
    }
  };

  const setTheme = (t: string) => {
    setThemeState(t);
    localStorage.setItem('quran_theme', t);
    applyTheme(t);
  };

  const setSelectedReciter = (r: typeof RECITERS[0]) => {
    setSelectedReciterState(r);
    localStorage.setItem('reciter_id', r.id);
  };

  return (
    <AppContext.Provider value={{
      theme, setTheme,
      selectedReciter, setSelectedReciter,
      playingAudioSurah, setPlayingAudioSurah,
      audioPlayerRef,
      dailyStreak,
      hijriDate
    }}>
      {/* Global Audio Player */}
      <audio
        ref={audioPlayerRef}
        src={playingAudioSurah ? `${selectedReciter.url}/${playingAudioSurah.toString().padStart(3, '0')}.mp3` : undefined}
        onEnded={() => setPlayingAudioSurah(null)}
      />
      {children}
    </AppContext.Provider>
  );
}

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within an AppProvider");
  return context;
};
