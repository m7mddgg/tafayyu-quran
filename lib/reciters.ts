export const RECITERS = [
  { id: 'yasser', name: 'ياسر الدوسري', url: 'https://server11.mp3quran.net/yasser' },
  { id: 'yasser_yt', name: 'ياسر الدوسري (قراءات مؤثرة)', url: '/api/youtube?reciter=yasser_yt', isApi: true },
  { id: 'mishary', name: 'مشاري العفاسي', url: 'https://server8.mp3quran.net/afs' },
  { id: 'abdulbasit', name: 'عبد الباسط عبد الصمد', url: 'https://server7.mp3quran.net/basit' },
  { id: 'maher', name: 'ماهر المعيقلي', url: 'https://server12.mp3quran.net/maher' },
  { id: 'husary', name: 'محمود خليل الحصري', url: 'https://server13.mp3quran.net/husr' },
  { id: 'nuainy', name: 'أحمد نعينع', url: 'https://server11.mp3quran.net/ahmad_nu' },
  { id: 'mustafa', name: 'مصطفى إسماعيل', url: 'https://server8.mp3quran.net/mustafa' },
];

export const getAudioUrl = (reciter: typeof RECITERS[number], surahNumber: number, surahName: string) => {
  if (reciter.isApi) {
    return `${reciter.url}&surah=${surahNumber}&name=${encodeURIComponent(surahName)}`;
  }
  return `${reciter.url}/${String(surahNumber).padStart(3, '0')}.mp3`;
};
