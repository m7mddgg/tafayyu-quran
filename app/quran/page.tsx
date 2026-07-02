"use client";
import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAppContext, RECITERS } from '../context/AppContext';

export default function QuranPage() {
  const { theme, selectedReciter, setSelectedReciter, playingAudioSurah, setPlayingAudioSurah, audioPlayerRef } = useAppContext();
  
  const [surahs, setSurahs] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState<number | null>(null);
  const [pageAyahs, setPageAyahs] = useState<any[]>([]);
  const [isLoadingPage, setIsLoadingPage] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [savedPage, setSavedPage] = useState<number | null>(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [expandedTafsir, setExpandedTafsir] = useState<Record<number, boolean>>({});

  // Interactive Mode
  const [isInteractiveMode, setIsInteractiveMode] = useState(false);
  const [interactiveAyahs, setInteractiveAyahs] = useState<any[]>([]);
  const [currentAyahIndex, setCurrentAyahIndex] = useState<number>(-1);
  const [isPlayingInteractive, setIsPlayingInteractive] = useState(false);
  const interactiveAudioRef = useRef<HTMLAudioElement | null>(null);

  // Khatmah
  const [khatmahGoal, setKhatmahGoal] = useState<number | null>(null);
  const [khatmahStartDate, setKhatmahStartDate] = useState<string | null>(null);
  const [readPages, setReadPages] = useState<number[]>([]);

  useEffect(() => {
    axios.get('https://api.alquran.cloud/v1/surah')
      .then(response => setSurahs(response.data.data))
      .catch(error => console.error(error));

    const savedBookmarks = localStorage.getItem('quran_bookmarks');
    if (savedBookmarks) setBookmarks(JSON.parse(savedBookmarks));

    const saved = localStorage.getItem('quran_saved_page');
    if (saved) setSavedPage(parseInt(saved));

    const savedGoal = localStorage.getItem('khatmahGoal');
    const savedStart = localStorage.getItem('khatmahStartDate');
    const savedPages = localStorage.getItem('readPages');
    if (savedGoal) setKhatmahGoal(Number(savedGoal));
    if (savedStart) setKhatmahStartDate(savedStart);
    if (savedPages) setReadPages(JSON.parse(savedPages));
  }, []);

  const loadPage = (pageNumber: number) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setIsLoadingPage(true);
    setExpandedTafsir({});
    Promise.all([
      axios.get(`https://api.alquran.cloud/v1/page/${pageNumber}/quran-uthmani`),
      axios.get(`https://api.alquran.cloud/v1/page/${pageNumber}/ar.muyassar`),
      axios.get(`https://api.alquran.cloud/v1/page/${pageNumber}/en.sahih`),
    ])
      .then(([uthmaniRes, tafsirRes, translationRes]) => {
        const uthmaniAyahs = uthmaniRes.data.data.ayahs;
        const tafsirAyahs = tafsirRes.data.data.ayahs;
        const translationAyahs = translationRes.data.data.ayahs;
        const merged = uthmaniAyahs.map((ayah: any, i: number) => ({
          ...ayah,
          tafsir: tafsirAyahs[i]?.text || '',
          translation: translationAyahs[i]?.text || '',
        }));
        setPageAyahs(merged);
        setCurrentPage(pageNumber);
      })
      .catch(error => console.error(error))
      .finally(() => setIsLoadingPage(false));
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const response = await axios.get(`https://api.alquran.cloud/v1/search/${encodeURIComponent(searchQuery)}/all/ar.quran-simple`);
      setSearchResults(response.data.data.matches);
    } catch (error) {
      console.error('Search error', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleBookmark = (ayah: any) => {
    const exists = bookmarks.find(b => b.number === ayah.number);
    let newBookmarks;
    if (exists) {
      newBookmarks = bookmarks.filter(b => b.number !== ayah.number);
    } else {
      newBookmarks = [...bookmarks, {
        number: ayah.number,
        surahName: ayah.surah.name,
        ayahNumberInSurah: ayah.numberInSurah,
        text: ayah.text,
        page: ayah.page
      }];
    }
    setBookmarks(newBookmarks);
    localStorage.setItem('quran_bookmarks', JSON.stringify(newBookmarks));
  };

  const markPageAsRead = (page: number) => {
    if (!readPages.includes(page)) {
      const newPages = [...readPages, page];
      setReadPages(newPages);
      localStorage.setItem('readPages', JSON.stringify(newPages));
    }
  };

  // Render Page view
  if (currentPage !== null) {
    const isPageRead = readPages.includes(currentPage);
    return (
      <div className="container mx-auto p-4 md:p-8 max-w-4xl relative min-h-[calc(100vh-80px)]">
        <div className="flex justify-between items-center mb-6 bg-white/80 dark:bg-gray-800/80 p-4 rounded-2xl shadow-sm backdrop-blur-md sticky top-4 z-10">
          <button onClick={() => setCurrentPage(null)} className="px-4 py-2 bg-emerald-50 text-emerald-700 dark:bg-gray-700 dark:text-emerald-300 font-bold rounded-xl shadow-sm hover:bg-emerald-100 transition-colors">
            العودة ⬅️
          </button>
          <div className="flex gap-2">
             <button onClick={() => {
                localStorage.setItem('quran_saved_page', currentPage.toString());
                setSavedPage(currentPage);
             }} className={`px-4 py-2 rounded-xl font-bold shadow-sm transition-colors ${savedPage === currentPage ? 'bg-amber-100 text-amber-700 border-amber-300 border' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}>
               {savedPage === currentPage ? 'محفوظة 🔖' : 'حفظ الصفحة 🔖'}
             </button>
             <button onClick={() => markPageAsRead(currentPage)} className={`px-4 py-2 rounded-xl font-bold shadow-sm transition-colors ${isPageRead ? 'bg-emerald-100 text-emerald-700 border-emerald-300 border' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}>
               {isPageRead ? 'مقروءة ✅' : 'تأكيد القراءة ✅'}
             </button>
          </div>
        </div>

        {isLoadingPage ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
          </div>
        ) : (
          <div className="quran-page-container bg-[#fdfaf6] dark:bg-[#1a202c] p-6 md:p-12 rounded-[2rem] shadow-lg border border-[#e6dfd1] dark:border-gray-700 min-h-[80vh] flex flex-col justify-between" style={{
            backgroundImage: theme === 'sepia' ? 'url("https://www.transparenttextures.com/patterns/cream-paper.png")' : 'none'
          }}>
            <div className="text-center font-quran text-2xl md:text-4xl leading-[2.5] md:leading-[3] tracking-wide text-gray-900 dark:text-gray-100">
              {pageAyahs.map((ayah: any, index: number) => (
                <span key={ayah.number}>
                  {index === 0 && ayah.surah.number !== 1 && ayah.numberInSurah === 1 && (
                    <div className="text-center font-bold text-emerald-800 dark:text-emerald-400 my-8 bg-emerald-50 dark:bg-gray-800 py-3 rounded-xl border border-emerald-100 dark:border-gray-700 shadow-sm">
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </div>
                  )}
                  <span className="inline leading-loose hover:text-emerald-700 transition-colors cursor-pointer" onClick={() => setExpandedTafsir(prev => ({...prev, [ayah.number]: !prev[ayah.number]}))}>
                    {ayah.text.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '')}
                  </span>
                  <span className="ayah-number mx-2 text-emerald-600 dark:text-emerald-400 select-none">
                    ﴿{ayah.numberInSurah}﴾
                  </span>
                  
                  {expandedTafsir[ayah.number] && (
                    <div className="block bg-emerald-50/50 dark:bg-gray-800/80 backdrop-blur-sm p-4 md:p-6 my-4 rounded-2xl text-base md:text-lg border-r-4 border-emerald-500 shadow-sm text-right">
                      <p className="text-gray-700 dark:text-gray-300 leading-relaxed font-sans font-medium mb-3">{ayah.tafsir}</p>
                      {showTranslation && (
                         <p className="text-gray-600 dark:text-gray-400 dir-ltr text-left border-t border-gray-200 dark:border-gray-700 pt-3 mt-3">{ayah.translation}</p>
                      )}
                      <div className="flex gap-2 mt-4 pt-3 border-t border-emerald-100 dark:border-gray-700 justify-end">
                        <button onClick={() => toggleBookmark(ayah)} className="px-4 py-2 bg-white dark:bg-gray-700 text-sm font-bold text-emerald-600 dark:text-emerald-400 rounded-xl shadow-sm border border-emerald-100 dark:border-gray-600">
                          {bookmarks.find(b => b.number === ayah.number) ? 'إزالة العلامة' : 'حفظ الآية'}
                        </button>
                        <button onClick={() => setShowTranslation(!showTranslation)} className="px-4 py-2 bg-white dark:bg-gray-700 text-sm font-bold text-emerald-600 dark:text-emerald-400 rounded-xl shadow-sm border border-emerald-100 dark:border-gray-600">
                          {showTranslation ? 'إخفاء الترجمة' : 'إظهار الترجمة (EN)'}
                        </button>
                      </div>
                    </div>
                  )}
                </span>
              ))}
            </div>

            {/* Pagination Controls */}
            <div className="flex justify-between items-center mt-12 border-t border-emerald-200 dark:border-gray-700 pt-6">
              <button disabled={currentPage === 604} onClick={() => loadPage(currentPage + 1)} className="px-6 py-3 bg-emerald-600 text-white rounded-2xl disabled:opacity-50 font-bold hover:bg-emerald-700 shadow-md">التالية ⬅️</button>
              <div className="flex flex-col items-center">
                <span className="font-bold text-gray-500">{currentPage}</span>
              </div>
              <button disabled={currentPage === 1} onClick={() => loadPage(currentPage - 1)} className="px-6 py-3 bg-emerald-600 text-white rounded-2xl disabled:opacity-50 font-bold hover:bg-emerald-700 shadow-md">➡️ السابقة</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Surah List View
  return (
    <div className="container mx-auto p-4 md:p-8 min-h-[calc(100vh-80px)]">
      <div className="bg-white/80 dark:bg-gray-800/80 p-6 rounded-[2rem] shadow-sm mb-8 backdrop-blur-md border border-gray-100 dark:border-gray-700">
        <h1 className="text-3xl font-bold text-emerald-800 dark:text-emerald-400 mb-6 font-quran text-center">المصحف الشريف</h1>
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن آية أو كلمة في القرآن..."
            className="flex-1 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"
          />
          <button type="submit" disabled={isSearching} className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 rounded-xl font-bold transition shadow-md">
            {isSearching ? 'يبحث...' : 'بحث'}
          </button>
        </form>
      </div>

      {searchResults.length > 0 ? (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4 px-2">
             <h2 className="text-2xl font-bold text-emerald-800 dark:text-emerald-400">نتائج البحث ({searchResults.length})</h2>
             <button onClick={() => setSearchResults([])} className="text-gray-500 hover:text-gray-700">مسح النتائج ✖️</button>
          </div>
          <div className="space-y-4">
            {searchResults.map((result: any) => (
              <div key={result.number} className="bg-white/80 dark:bg-gray-800/80 p-5 rounded-2xl shadow-sm border border-emerald-100 dark:border-gray-700 hover:shadow-md transition">
                <p className="text-xl md:text-2xl font-quran leading-loose mb-3" dangerouslySetInnerHTML={{ __html: result.text.replace(new RegExp(searchQuery, 'g'), `<span class="bg-amber-200 dark:bg-amber-900/50 text-amber-900 dark:text-amber-100 px-1 rounded">${searchQuery}</span>`) }} />
                <div className="flex justify-between items-center text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  <span>سورة {result.surah.name} - آية {result.numberInSurah}</span>
                  <button onClick={() => loadPage(result.page)} className="bg-emerald-50 dark:bg-gray-700 px-4 py-2 rounded-xl border border-emerald-100 dark:border-gray-600 hover:bg-emerald-100">
                    الذهاب للصفحة {result.page}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {surahs.map((surah) => (
            <div key={surah.number} className="group bg-white/80 dark:bg-gray-800/80 p-5 rounded-3xl shadow-sm hover:shadow-lg transition-all duration-300 border border-transparent hover:border-emerald-200 dark:hover:border-emerald-800 backdrop-blur-md relative overflow-hidden flex flex-col justify-between min-h-[140px]">
               <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-50 dark:bg-gray-700 rounded-bl-[100%] z-0 opacity-50 group-hover:scale-110 transition-transform"></div>
               <div className="relative z-10">
                 <div className="flex justify-between items-start mb-2">
                   <div className="flex items-center gap-3">
                     <span className="flex items-center justify-center w-10 h-10 bg-emerald-100 dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 rounded-xl font-bold">{surah.number}</span>
                     <h2 className="text-xl font-bold font-quran text-gray-800 dark:text-gray-100">{surah.name}</h2>
                   </div>
                   <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-500 px-2 py-1 rounded-lg font-medium">{surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}</span>
                 </div>
                 <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 px-1 text-right">آياتها: {surah.numberOfAyahs}</p>
               </div>
               
               <div className="flex justify-between mt-4 relative z-10 border-t border-gray-100 dark:border-gray-700 pt-3">
                 <button onClick={() => loadPage(surah.page)} className="text-emerald-600 dark:text-emerald-400 font-bold hover:text-emerald-800 text-sm flex items-center gap-1 bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1.5 rounded-lg transition-colors">
                   📖 قراءة
                 </button>
                 <button 
                   onClick={() => setPlayingAudioSurah(playingAudioSurah === surah.number ? null : surah.number)} 
                   className={`text-sm font-bold flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${playingAudioSurah === surah.number ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200'}`}
                 >
                   {playingAudioSurah === surah.number ? '⏹️ إيقاف' : '🎧 استماع'}
                 </button>
               </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
