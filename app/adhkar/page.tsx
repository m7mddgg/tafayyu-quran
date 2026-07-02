"use client";
import { useState, useEffect } from 'react';
import axios from 'axios';

export default function AdhkarPage() {
  const [adhkarData, setAdhkarData] = useState<any[]>([]);
  const [selectedAdhkarCategory, setSelectedAdhkarCategory] = useState<string | null>(null);
  const [adhkarCounts, setAdhkarCounts] = useState<Record<string, number>>({});
  
  const [tasbeehCount, setTasbeehCount] = useState<number>(0);
  const [tasbeehText, setTasbeehText] = useState<string>("سُبْحَانَ اللَّهِ");
  const tasbeehOptions = [
    "سُبْحَانَ اللَّهِ", 
    "الْحَمْدُ لِلَّهِ", 
    "لَا إِلَهَ إِلَّا اللَّهُ", 
    "اللَّهُ أَكْبَرُ", 
    "أَسْتَغْفِرُ اللَّهَ", 
    "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ", 
    "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ"
  ];

  useEffect(() => {
    axios.get('https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json')
      .then(response => setAdhkarData(response.data))
      .catch(error => console.error(error));
  }, []);

  if (selectedAdhkarCategory) {
    const categoryAdhkar = adhkarData.filter((a: any) => a.category === selectedAdhkarCategory);
    return (
      <div className="container mx-auto p-4 md:p-8 max-w-3xl min-h-[calc(100vh-80px)]">
        <button onClick={() => setSelectedAdhkarCategory(null)} className="mb-6 px-4 py-2 bg-emerald-50 text-emerald-700 dark:bg-gray-800 dark:text-emerald-400 font-bold rounded-xl shadow-sm hover:bg-emerald-100 transition-colors">
          العودة للأذكار ⬅️
        </button>
        <h2 className="text-3xl font-bold text-emerald-800 dark:text-emerald-400 mb-8 text-center">{selectedAdhkarCategory}</h2>
        <div className="space-y-6">
          {categoryAdhkar.map((dhikr: any, index: number) => {
             const key = `${selectedAdhkarCategory}-${index}`;
             const count = adhkarCounts[key] || 0;
             const target = parseInt(dhikr.count) || 1;
             const isDone = count >= target;
             return (
               <div key={index} className={`bg-white/80 dark:bg-gray-800/80 p-6 rounded-[2rem] shadow-sm border ${isDone ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/20' : 'border-gray-100 dark:border-gray-700'} relative overflow-hidden backdrop-blur-md`}>
                 <p className="text-xl leading-loose font-quran text-gray-800 dark:text-gray-100 mb-4">{dhikr.text}</p>
                 {dhikr.description && <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 bg-gray-50 dark:bg-gray-900/50 p-3 rounded-xl">{dhikr.description}</p>}
                 <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                   <button 
                     onClick={() => { if (!isDone) setAdhkarCounts(prev => ({...prev, [key]: count + 1})) }}
                     disabled={isDone}
                     className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold shadow-md transition-all active:scale-95 ${isDone ? 'bg-emerald-500 text-white shadow-emerald-200' : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border-4 border-white dark:border-gray-800'}`}
                   >
                     {isDone ? '✓' : count}
                   </button>
                   <span className="font-bold text-gray-500 dark:text-gray-400">التكرار: {dhikr.count}</span>
                 </div>
               </div>
             );
          })}
        </div>
      </div>
    );
  }

  const categories = Array.from(new Set(adhkarData.map((a: any) => a.category)));

  return (
    <div className="container mx-auto p-4 md:p-8 min-h-[calc(100vh-80px)]">
      {/* Tasbeeh Section */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-8 md:p-12 rounded-[3rem] shadow-2xl mb-12 flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, white 2px, transparent 2px)', backgroundSize: '20px 20px' }}></div>
        <h2 className="text-3xl font-bold mb-6 text-emerald-50 relative z-10 font-quran drop-shadow-md">المسبحة الإلكترونية</h2>
        
        <select 
          value={tasbeehText} 
          onChange={(e) => { setTasbeehText(e.target.value); setTasbeehCount(0); }}
          className="mb-8 p-4 rounded-2xl bg-white/20 backdrop-blur-md text-white font-bold text-xl md:text-2xl border border-white/30 focus:outline-none focus:ring-4 focus:ring-white/50 text-center appearance-none cursor-pointer hover:bg-white/30 transition shadow-inner max-w-full"
        >
          {tasbeehOptions.map(opt => <option key={opt} value={opt} className="text-gray-800">{opt}</option>)}
        </select>

        <button 
          onClick={() => {
            setTasbeehCount(prev => prev + 1);
            if (navigator.vibrate) navigator.vibrate(50);
          }}
          className="w-48 h-48 md:w-56 md:h-56 bg-white rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.3)] active:scale-90 transition-transform duration-200 border-8 border-emerald-500 relative z-10 group"
        >
          <span className="text-6xl md:text-7xl font-black text-emerald-600 group-hover:scale-110 transition-transform">{tasbeehCount}</span>
        </button>

        <button 
          onClick={() => { setTasbeehCount(0); if (navigator.vibrate) navigator.vibrate([50, 50, 50]); }}
          className="mt-8 px-6 py-2 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-full text-white text-sm font-bold border border-white/30 transition shadow-sm relative z-10"
        >
          تصفير العداد 🔄
        </button>
      </div>

      {/* Adhkar Categories */}
      <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-6 px-2">الأذكار والمأثورات</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-8">
        {categories.map((category: any) => (
          <button
            key={category}
            onClick={() => {
              setSelectedAdhkarCategory(category);
              window.scrollTo(0, 0);
            }}
            className="bg-white/80 dark:bg-gray-800/80 p-6 rounded-3xl shadow-sm hover:shadow-lg transition-all border border-gray-100 dark:border-gray-700 hover:border-emerald-300 flex flex-col items-center justify-center gap-4 group backdrop-blur-md"
          >
            <div className="w-16 h-16 bg-emerald-50 dark:bg-gray-700 rounded-full flex items-center justify-center text-3xl group-hover:scale-110 transition-transform shadow-inner">
              {category.includes('الصباح') ? '🌅' : category.includes('المساء') ? '🌃' : category.includes('النوم') ? '😴' : category.includes('الصلاة') ? '🕌' : '📖'}
            </div>
            <span className="font-bold text-gray-700 dark:text-gray-300 text-center leading-tight">{category}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
