"use client";
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAppContext, RECITERS } from '../context/AppContext';

export default function MorePage() {
  const { theme, setTheme, selectedReciter, setSelectedReciter } = useAppContext();
  
  const [fatawaData, setFatawaData] = useState<any[]>([]);
  const [selectedFatawaCategory, setSelectedFatawaCategory] = useState<string | null>(null);
  const [expandedFatawa, setExpandedFatawa] = useState<Record<number, boolean>>({});

  // Qibla State
  const [qiblaAngle, setQiblaAngle] = useState<number | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [showQibla, setShowQibla] = useState(false);

  useEffect(() => {
    axios.get('/data/fatawa.json')
      .then(response => setFatawaData(response.data))
      .catch(error => console.error('Error loading fatawa', error));
  }, []);

  const initQibla = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((position) => {
        const { latitude, longitude } = position.coords;
        const kaabaLat = 21.422487;
        const kaabaLng = 39.826206;
        
        const lat1 = latitude * Math.PI / 180;
        const lat2 = kaabaLat * Math.PI / 180;
        const dLng = (kaabaLng - longitude) * Math.PI / 180;
        
        const y = Math.sin(dLng) * Math.cos(lat2);
        const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
        let qibla = Math.atan2(y, x) * 180 / Math.PI;
        qibla = (qibla + 360) % 360;
        setQiblaAngle(qibla);
        setShowQibla(true);

        const handleOrientation = (event: any) => {
          let heading = event.webkitCompassHeading || Math.abs(event.alpha - 360);
          setDeviceHeading(heading);
        };

        if ((window as any).DeviceOrientationEvent) {
          if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
            (DeviceOrientationEvent as any).requestPermission().then((state: string) => {
              if (state === 'granted') {
                window.addEventListener('deviceorientation', handleOrientation);
              }
            });
          } else {
            window.addEventListener('deviceorientationabsolute', handleOrientation);
            window.addEventListener('deviceorientation', handleOrientation);
          }
        }
      });
    }
  };

  if (selectedFatawaCategory) {
    const categoryData = fatawaData.find((c: any) => c.category === selectedFatawaCategory);
    return (
      <div className="container mx-auto p-4 md:p-8 max-w-3xl min-h-[calc(100vh-80px)]">
        <button onClick={() => setSelectedFatawaCategory(null)} className="mb-6 px-4 py-2 bg-emerald-50 text-emerald-700 dark:bg-gray-800 dark:text-emerald-400 font-bold rounded-xl shadow-sm hover:bg-emerald-100 transition-colors">
          العودة ⬅️
        </button>
        <h2 className="text-3xl font-bold text-emerald-800 dark:text-emerald-400 mb-8 text-center">{selectedFatawaCategory}</h2>
        <div className="space-y-4">
          {categoryData?.items.map((item: any, idx: number) => (
            <div key={idx} className="bg-white/80 dark:bg-gray-800/80 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden backdrop-blur-md">
              <button 
                onClick={() => setExpandedFatawa(prev => ({...prev, [idx]: !prev[idx]}))}
                className="w-full text-right p-5 font-bold text-gray-800 dark:text-gray-200 hover:bg-emerald-50 dark:hover:bg-gray-700/50 transition flex justify-between items-center"
              >
                <span className="text-lg">{item.title}</span>
                <span className="text-emerald-600">{expandedFatawa[idx] ? '➖' : '➕'}</span>
              </button>
              {expandedFatawa[idx] && (
                <div className="p-5 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/50">
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed font-sans">{item.content}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8 min-h-[calc(100vh-80px)] space-y-8 max-w-4xl">
      
      {/* Settings Section */}
      <section className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md p-6 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700">
        <h2 className="text-2xl font-bold text-emerald-800 dark:text-emerald-400 mb-6 flex items-center gap-2">
          <span>⚙️</span> إعدادات التطبيق
        </h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-gray-700 dark:text-gray-300 font-bold mb-3">القارئ المفضل 🎧</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {RECITERS.map(reciter => (
                <button
                  key={reciter.id}
                  onClick={() => setSelectedReciter(reciter)}
                  className={`p-3 rounded-xl border text-sm font-bold transition-all ${selectedReciter.id === reciter.id ? 'bg-emerald-600 border-emerald-600 text-white shadow-md' : 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-emerald-300'}`}
                >
                  {reciter.name}
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block text-gray-700 dark:text-gray-300 font-bold mb-3">المظهر 🎨</label>
            <div className="flex gap-3">
              <button onClick={() => setTheme('light')} className={`flex-1 p-3 rounded-xl border font-bold transition-all ${theme === 'light' ? 'bg-white border-emerald-500 text-emerald-600 shadow-md ring-2 ring-emerald-500/20' : 'bg-gray-50 border-gray-200 text-gray-600'}`}>فاتح</button>
              <button onClick={() => setTheme('dark')} className={`flex-1 p-3 rounded-xl border font-bold transition-all ${theme === 'dark' ? 'bg-gray-800 border-emerald-500 text-emerald-400 shadow-md ring-2 ring-emerald-500/20' : 'bg-gray-700 border-gray-600 text-gray-300'}`}>داكن</button>
              <button onClick={() => setTheme('sepia')} className={`flex-1 p-3 rounded-xl border font-bold transition-all ${theme === 'sepia' ? 'bg-amber-100 border-amber-500 text-amber-700 shadow-md ring-2 ring-amber-500/20' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>ورقي</button>
            </div>
          </div>
        </div>
      </section>

      {/* Qibla Section */}
      <section className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 rounded-[2rem] shadow-xl text-center relative overflow-hidden">
        <h2 className="text-2xl font-bold mb-4 font-quran">تحديد اتجاه القبلة 🧭</h2>
        {!showQibla ? (
          <div className="py-6">
            <p className="mb-6 opacity-90">السماح بالوصول للموقع ومعرفة الاتجاه الدقيق للقبلة للصلاة.</p>
            <button onClick={initQibla} className="px-8 py-3 bg-white text-emerald-700 rounded-xl font-bold hover:bg-emerald-50 transition shadow-lg">
              تحديد القبلة الآن
            </button>
          </div>
        ) : (
          <div className="py-8 flex flex-col items-center">
            {qiblaAngle && deviceHeading !== null ? (
              <div className="relative w-64 h-64 bg-emerald-800/50 rounded-full border-4 border-emerald-400/50 shadow-inner flex items-center justify-center">
                <div 
                  className="absolute w-full h-full transition-transform duration-500 ease-out"
                  style={{ transform: `rotate(${qiblaAngle - deviceHeading}deg)` }}
                >
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 text-4xl">🕋</div>
                  <div className="absolute top-16 bottom-16 left-1/2 -translate-x-1/2 w-1 bg-gradient-to-b from-white to-transparent opacity-50"></div>
                </div>
                <div className="absolute text-center">
                  <div className="w-4 h-4 bg-red-500 rounded-full mx-auto mb-1 shadow-[0_0_10px_red]"></div>
                  <span className="text-xs font-bold text-emerald-200">هاتفك</span>
                </div>
              </div>
            ) : (
              <p className="text-emerald-100 bg-emerald-800/50 p-4 rounded-xl border border-emerald-500/50">يرجى تحريك الهاتف على شكل رقم 8 لمعايرة البوصلة.</p>
            )}
          </div>
        )}
      </section>

      {/* Fatawa Section */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-6 px-2">الفتاوى والأحكام 📚</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {fatawaData.map((category: any, idx: number) => (
            <button
              key={idx}
              onClick={() => setSelectedFatawaCategory(category.category)}
              className="bg-white/80 dark:bg-gray-800/80 p-6 rounded-2xl shadow-sm hover:shadow-md transition text-right flex justify-between items-center border border-gray-100 dark:border-gray-700 backdrop-blur-md"
            >
              <span className="font-bold text-emerald-800 dark:text-emerald-400">{category.category}</span>
              <span className="text-gray-400 text-sm">{category.items.length} فتوى</span>
            </button>
          ))}
        </div>
      </section>

    </div>
  );
}
