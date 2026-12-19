type Verse = { text: string; numberInSurah: number; surah: { number: number } };

export function hasOpening(v: Verse) {
  return v.numberInSurah === 1 && ![1, 9].includes(v.surah.number);
}

export function verseText(v: Verse) {
  const text = v.text.trim();
  if (!hasOpening(v)) return text;
  const prefix = text.match(/^(?:\S+\s+){4}(?=\S)/)?.[0];
  if (!prefix) return text;
  const plain = prefix.replace(/[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]/g, '')
    .replace(/ٱ/g, 'ا').trim().replace(/\s+/g, ' ');
  return plain === 'بسم الله الرحمن الرحيم' ? text.slice(prefix.length) : text;
}

export function readPagesFrom(storage: Storage) {
  function pages(key: string): number[] {
    try {
      const data = JSON.parse(storage.getItem(key) ?? '[]');
      return Array.isArray(data) ? data.filter(n => Number.isInteger(n) && n >= 1 && n <= 604) : [];
    } catch { return []; }
  }
  const current = pages('readPages');
  const legacy = pages('khatmah_pages');
  if (!legacy.length) return current;
  const restored = [...new Set([...current, ...legacy])];
  try {
    storage.setItem('khatmah_backup', JSON.stringify({current, legacy}));
    storage.setItem('readPages', JSON.stringify(restored));
    storage.removeItem('khatmah_pages');
  } catch (error) { console.error(error); }
  return restored;
}

export function duePrayer(times: {name:string; time:string}[], previous:number, now:number) {
  return times.find(({time,name}) => {
    const [hour, minute] = time.split(' ')[0].split(':').map(Number);
    const at = new Date(now).setHours(hour, minute, 0, 0);
    return name !== 'الشروق' && previous < at && at <= now && now - at < 60000;
  });
}
