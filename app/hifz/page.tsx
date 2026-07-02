"use client";
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const normalizeArabicText = (text: string) => {
  if (!text) return '';
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '') // إزالة التشكيل
    .replace(/[أإآٱ]/g, 'ا') // توحيد الألف
    .replace(/ة/g, 'ه') // توحيد التاء المربوطة والهاء
    .replace(/ي/g, 'ى'); // توحيد الياء والألف المقصورة
};

export default function HifzPage() {
  const [hifzGoal, setHifzGoal] = useState<number | null>(null);
  const [hifzStartDate, setHifzStartDate] = useState<string | null>(null);
  const [hifzPages, setHifzPages] = useState<number[]>([]);
  
  const [hifzSessionActive, setHifzSessionActive] = useState<boolean>(false);
  const [hifzCurrentPage, setHifzCurrentPage] = useState<number | null>(null);
  const [hifzWords, setHifzWords] = useState<any[]>([]);
  const [hifzExpectedWordIndex, setHifzExpectedWordIndex] = useState<number>(0);
  const [isHifzListening, setIsHifzListening] = useState<boolean>(false);
  const [hifzWrongWord, setHifzWrongWord] = useState<boolean>(false);
  const [isBlindMode, setIsBlindMode] = useState<boolean>(true);
  const [hifzCompletedSurahs, setHifzCompletedSurahs] = useState<number[]>([]);
  const [hifzNextSurah, setHifzNextSurah] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const hifzWordsRef = useRef<any[]>([]);
  const hifzIdxRef = useRef<number>(0);
  const isIntentionalStopRef = useRef<boolean>(false);

  useEffect(() => {
    const savedGoal = localStorage.getItem('hifzGoal');
    const savedStart = localStorage.getItem('hifzStartDate');
    const savedPages = localStorage.getItem('hifzPages');
    if (savedGoal) setHifzGoal(Number(savedGoal));
    if (savedStart) setHifzStartDate(savedStart);
    if (savedPages) setHifzPages(JSON.parse(savedPages));
  }, []);

  const startHifzPlan = (days: number) => {
    setHifzGoal(days);
    setHifzStartDate(new Date().toISOString());
    setHifzPages([]);
    localStorage.setItem('hifzGoal', String(days));
    localStorage.setItem('hifzStartDate', new Date().toISOString());
    localStorage.setItem('hifzPages', JSON.stringify([]));
  };

  const markHifzPageAsDone = (page: number) => {
    if (!hifzPages.includes(page)) {
      const newPages = [...hifzPages, page];
      setHifzPages(newPages);
      localStorage.setItem('hifzPages', JSON.stringify(newPages));
    }
  };

  const stopHifzListening = (intentional = true) => {
    if (intentional) isIntentionalStopRef.current = true;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsHifzListening(false);
  };

  const startHifzListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("عذراً، متصفحك لا يدعم التعرف على الصوت. الرجاء استخدام متصفح كروم (Chrome).");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'ar-SA';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognitionRef.current = recognition;
    isIntentionalStopRef.current = false;

    recognition.onresult = (event: any) => {
      if (hifzWrongWord) return;
      
      let currentIdx = hifzIdxRef.current;
      const currentWords = hifzWordsRef.current;
      if (currentIdx >= currentWords.length) return;

      const lastResult = event.results[event.results.length - 1];
      if (!lastResult.isFinal) return;

      const transcript = lastResult[0].transcript;
      const spokenWords = normalizeArabicText(transcript).split(' ').filter((w: string) => w.trim());

      let matchedCount = 0;
      for (const spokenWord of spokenWords) {
        if (currentIdx >= currentWords.length) break;
        const expectedWord = currentWords[currentIdx].normalized;

        if (spokenWord === expectedWord || (spokenWord.length >= 3 && expectedWord.length >= 3 && spokenWord.includes(expectedWord))) {
          matchedCount++;
          const idx = currentIdx;
          setHifzWords(prev => {
            const newWords = [...prev];
            newWords[idx].match = true;
            newWords[idx].isHint = false;
            newWords[idx].isWrong = false;
            hifzWordsRef.current = newWords;
            return newWords;
          });
          currentIdx++;
          hifzIdxRef.current = currentIdx;
          setHifzExpectedWordIndex(currentIdx);
        } else {
          setHifzWrongWord(true);
          setHifzWords(prev => {
            const newWords = [...prev];
            newWords[currentIdx].isWrong = true;
            hifzWordsRef.current = newWords;
            return newWords;
          });
          stopHifzListening(false);
          break;
        }
      }
    };

    recognition.onend = () => {
      if (!isIntentionalStopRef.current && !hifzWrongWord && hifzIdxRef.current < hifzWordsRef.current.length) {
        try { recognition.start(); } catch (e) {}
      } else {
        setIsHifzListening(false);
      }
    };

    recognition.onerror = (e: any) => {
      console.error("Speech Recognition Error", e);
      setIsHifzListening(false);
    };

    try {
      recognition.start();
      setIsHifzListening(true);
    } catch (e) {
      console.error(e);
    }
  };

  const startHifzSession = async (pageNumber: number) => {
    setHifzSessionActive(true);
    setHifzCurrentPage(pageNumber);
    setHifzExpectedWordIndex(0);
    setHifzWrongWord(false);
    setHifzCompletedSurahs([]);
    setHifzNextSurah(null);
    hifzIdxRef.current = 0;
    
    try {
      const [uthmaniRes, cleanRes] = await Promise.all([
        axios.get(`https://api.alquran.cloud/v1/page/${pageNumber}/quran-uthmani`),
        axios.get(`https://api.alquran.cloud/v1/page/${pageNumber}/quran-simple-clean`)
      ]);
      
      const uthmaniAyahs = uthmaniRes.data.data.ayahs;
      const cleanAyahs = cleanRes.data.data.ayahs;
      
      const wordsArray: any[] = [];
      for (let i = 0; i < uthmaniAyahs.length; i++) {
        const uText = uthmaniAyahs[i].text.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '').trim();
        const cText = cleanAyahs[i].text.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '').trim();
        
        const uWords = uText.split(' ').filter((w: string) => w);
        const cWords = cText.split(' ').filter((w: string) => w);
        
        for (let j = 0; j < Math.max(uWords.length, cWords.length); j++) {
          if (uWords[j] || cWords[j]) {
            wordsArray.push({
              original: uWords[j] || cWords[j],
              normalized: normalizeArabicText(cWords[j] || uWords[j]),
              match: false,
              isHint: false,
              isWrong: false,
              surah: uthmaniAyahs[i].surah
            });
          }
        }
      }
      
      setHifzWords(wordsArray);
      hifzWordsRef.current = wordsArray;
    } catch (e) {
      console.error(e);
      setHifzSessionActive(false);
    }
  };

  if (hifzSessionActive && hifzCurrentPage) {
    const isDone = hifzExpectedWordIndex >= hifzWords.length && hifzWords.length > 0;
    return (
      <div className="container mx-auto p-4 md:p-8 min-h-[calc(100vh-80px)]">
        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-md p-6 rounded-[2rem] shadow-lg border border-emerald-100 dark:border-gray-700 mx-auto max-w-4xl relative">
          <button onClick={() => { stopHifzListening(); setHifzSessionActive(false); }} className="absolute top-6 left-6 text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 font-bold bg-gray-100 dark:bg-gray-700 px-4 py-2 rounded-xl">
             إنهاء الجلسة
          </button>
          
          <h2 className="text-2xl font-bold text-center text-emerald-700 dark:text-emerald-400 mb-8 mt-4">تسميع الصفحة {hifzCurrentPage}</h2>
          
          {!isDone && (
            <div className="flex justify-center gap-4 mb-8">
               <button 
                  onClick={isHifzListening ? () => stopHifzListening() : startHifzListening}
                  className={`flex items-center gap-2 px-8 py-4 rounded-2xl text-white font-bold transition-all shadow-md ${isHifzListening ? 'bg-red-500 hover:bg-red-600 animate-pulse' : 'bg-emerald-600 hover:bg-emerald-700'}`}
               >
                  <span className="text-2xl">{isHifzListening ? '⏹️' : '🎙️'}</span>
                  {isHifzListening ? 'إيقاف التسجيل' : 'ابدأ التسميع'}
               </button>
               <button 
                  onClick={() => setIsBlindMode(!isBlindMode)}
                  className={`flex items-center gap-2 px-6 py-4 rounded-2xl font-bold transition-all shadow-md ${isBlindMode ? 'bg-indigo-600 text-white hover:bg-indigo-700' : 'bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'}`}
               >
                  <span className="text-2xl">{isBlindMode ? '🙈' : '👁️'}</span>
                  {isBlindMode ? 'إخفاء' : 'إظهار'}
               </button>
            </div>
          )}

          <div className="quran-block bg-[#fdfaf6] dark:bg-[#1a202c] p-6 md:p-10 rounded-[2rem] border border-[#e6dfd1] dark:border-gray-700 text-center shadow-inner leading-[2.5] tracking-wide">
            {hifzWords.map((wordObj, i) => (
              <span key={i} className={`inline-block mx-1.5 font-quran text-2xl md:text-3xl transition-all duration-300 ${
                wordObj.match
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : wordObj.isHint
                    ? 'text-amber-500 dark:text-amber-300'
                    : wordObj.isWrong
                      ? 'text-red-500 dark:text-red-400 animate-pulse'
                      : isBlindMode 
                        ? 'text-transparent bg-gray-200 dark:bg-gray-700 rounded-lg select-none'
                        : 'text-gray-900 dark:text-gray-100'
              }`}>
                {wordObj.original}
              </span>
            ))}
          </div>

          {hifzWrongWord && !isDone && (
             <div className="mt-8 p-6 bg-red-50 dark:bg-red-900/20 rounded-2xl border border-red-200 dark:border-red-800 text-center backdrop-blur-sm">
               <p className="text-red-700 dark:text-red-400 font-bold mb-4 text-lg">⚠️ توقفت هنا، أعد قراءة الكلمة أو اطلب تلميحاً</p>
               <div className="flex justify-center gap-3">
                 <button onClick={() => {
                   setHifzWrongWord(false);
                   setHifzWords(prev => { const n = [...prev]; if(hifzIdxRef.current < n.length) n[hifzIdxRef.current].isWrong = false; hifzWordsRef.current = n; return n; });
                   startHifzListening();
                 }} className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold shadow-md transition">
                   🎙️ متابعة
                 </button>
                 <button onClick={() => {
                   setHifzWords(prev => { const n = [...prev]; if(hifzIdxRef.current < n.length) { n[hifzIdxRef.current].isHint = true; n[hifzIdxRef.current].isWrong = false; } hifzWordsRef.current = n; return n; });
                   setHifzWrongWord(false);
                 }} className="px-6 py-3 bg-amber-100 hover:bg-amber-200 text-amber-800 rounded-xl font-bold transition border border-amber-300 shadow-sm">
                   💡 تلميح
                 </button>
               </div>
             </div>
          )}
          
          {isDone && (
             <div className="mt-10 text-center animate-fade-in-up">
                <div className="text-4xl font-bold text-emerald-600 mb-3">🎉 ما شاء الله!</div>
                <p className="text-gray-500 dark:text-gray-400 mb-8 text-lg">أتممت تسميع الصفحة كاملةً. بارك الله فيك.</p>
                <button 
                   onClick={() => {
                     markHifzPageAsDone(hifzCurrentPage);
                     setHifzSessionActive(false);
                   }}
                   className="px-10 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold shadow-xl transition-transform hover:scale-105"
                >
                   اعتماد الحفظ والعودة
                </button>
             </div>
          )}
        </div>
      </div>
    );
  }

  if (!hifzGoal) {
    return (
      <div className="container mx-auto p-4 md:p-8 min-h-[calc(100vh-80px)] flex flex-col items-center justify-center">
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md p-8 md:p-12 rounded-[3rem] shadow-xl border border-emerald-100 dark:border-gray-700 text-center max-w-2xl w-full">
          <div className="text-7xl mb-6">🧠</div>
          <h1 className="text-3xl md:text-4xl font-bold text-emerald-800 dark:text-emerald-400 mb-6 font-quran">خطة حفظ القرآن</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-10 text-lg leading-relaxed">حدد المدة التي ترغب فيها بإتمام حفظ القرآن الكريم، وسنقوم بحساب الورد اليومي واختبارك بالصوت لضمان الحفظ.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button onClick={() => startHifzPlan(365 * 3)} className="px-6 py-4 bg-emerald-50 dark:bg-gray-700 hover:bg-emerald-100 dark:hover:bg-gray-600 text-emerald-800 dark:text-emerald-300 rounded-2xl font-bold border border-emerald-200 dark:border-gray-600 shadow-sm transition">3 سنوات</button>
            <button onClick={() => startHifzPlan(365 * 2)} className="px-6 py-4 bg-emerald-50 dark:bg-gray-700 hover:bg-emerald-100 dark:hover:bg-gray-600 text-emerald-800 dark:text-emerald-300 rounded-2xl font-bold border border-emerald-200 dark:border-gray-600 shadow-sm transition">سنتان</button>
            <button onClick={() => startHifzPlan(365)} className="px-6 py-4 bg-emerald-50 dark:bg-gray-700 hover:bg-emerald-100 dark:hover:bg-gray-600 text-emerald-800 dark:text-emerald-300 rounded-2xl font-bold border border-emerald-200 dark:border-gray-600 shadow-sm transition">سنة واحدة</button>
            <button onClick={() => startHifzPlan(30)} className="px-6 py-4 bg-emerald-50 dark:bg-gray-700 hover:bg-emerald-100 dark:hover:bg-gray-600 text-emerald-800 dark:text-emerald-300 rounded-2xl font-bold border border-emerald-200 dark:border-gray-600 shadow-sm transition">مراجعة (شهر)</button>
          </div>
        </div>
      </div>
    );
  }

  const pagesPerDay = Math.ceil(604 / hifzGoal);
  const start = new Date(hifzStartDate!);
  const now = new Date();
  const daysElapsed = Math.floor((now.getTime() - start.getTime()) / (1000 * 3600 * 24));
  const targetPages = Math.min((daysElapsed + 1) * pagesPerDay, 604);
  const isBehind = hifzPages.length < targetPages;
  const nextPageToMemorize = hifzPages.length > 0 ? Math.max(...hifzPages) + 1 : 1;

  return (
    <div className="container mx-auto p-4 md:p-8 min-h-[calc(100vh-80px)]">
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md p-6 md:p-10 rounded-[3rem] shadow-lg border border-emerald-100 dark:border-gray-700 mb-10 max-w-4xl mx-auto">
        <div className="flex justify-between items-start mb-8">
          <h1 className="text-3xl font-bold text-emerald-800 dark:text-emerald-400 font-quran">متابعة الحفظ</h1>
          <button onClick={() => {
            if(confirm('هل أنت متأكد من إعادة ضبط الخطة؟')) {
              setHifzGoal(null);
              localStorage.removeItem('hifzGoal');
            }
          }} className="text-sm text-red-500 hover:bg-red-50 px-3 py-1 rounded-lg transition">إعادة ضبط</button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <div className="bg-gray-50 dark:bg-gray-700/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-600 text-center shadow-sm">
            <span className="block text-gray-500 dark:text-gray-400 text-sm mb-2">هدف الحفظ</span>
            <span className="font-bold text-gray-800 dark:text-gray-200 text-2xl">{hifzGoal} يوم</span>
          </div>
          <div className="bg-gray-50 dark:bg-gray-700/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-600 text-center shadow-sm">
            <span className="block text-gray-500 dark:text-gray-400 text-sm mb-2">الورد اليومي</span>
            <span className="font-bold text-gray-800 dark:text-gray-200 text-2xl">{pagesPerDay} ص</span>
          </div>
          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-800/50 text-center shadow-sm">
            <span className="block text-emerald-600 dark:text-emerald-400 text-sm mb-2">ما تم حفظه</span>
            <span className="font-bold text-emerald-800 dark:text-emerald-300 text-2xl">{hifzPages.length} ص</span>
          </div>
          <div className={`p-5 rounded-2xl border text-center shadow-sm ${isBehind ? 'bg-red-50 border-red-100 dark:bg-red-900/20 dark:border-red-800/50' : 'bg-emerald-50 border-emerald-100 dark:bg-emerald-900/20 dark:border-emerald-800/50'}`}>
            <span className="block text-gray-500 dark:text-gray-400 text-sm mb-2">الحالة</span>
            <span className={`font-bold text-lg ${isBehind ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
              {isBehind ? `متأخر (${targetPages - hifzPages.length} ص)` : 'ممتاز!'}
            </span>
          </div>
        </div>

        <div className="text-center">
          <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200 mb-4">الورد الحالي: صفحة {nextPageToMemorize}</h3>
          <button 
            onClick={() => startHifzSession(nextPageToMemorize)}
            className="px-10 py-4 bg-gradient-to-r from-emerald-600 to-teal-500 text-white rounded-2xl font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all w-full md:w-auto text-lg"
          >
            🎙️ ابدأ تسميع الصفحة {nextPageToMemorize}
          </button>
        </div>
      </div>
    </div>
  );
}
