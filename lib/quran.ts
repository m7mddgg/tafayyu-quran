import axios from 'axios';
import type { Ayah } from './models';

// Cache only validated public editions. An older page is usable if the network is down.
export async function getVerses(page: number, edition: string, signal: AbortSignal, timeout = 15000) {
  const url = 'https://api.alquran.cloud/v1/page/' + page + '/' + edition;
  const read = (data: { number: number; ayahs: Ayah[] }) => {
    if (data.number !== page || !Array.isArray(data.ayahs) || !data.ayahs.length ||
        data.ayahs.some(a => !Number.isInteger(a.number) || !a.text || !a.surah?.number || a.page !== page)) {
      throw new Error('Invalid Quran page');
    }
    return data.ayahs;
  };
  try {
    const response = await axios.get(url, { signal, timeout });
    const data = response.data.data;
    const verses = read(data);
    if (!signal.aborted && 'caches' in window) {
      void caches.open('tafayyu-verses-v1')
        .then(cache => cache.put(url, Response.json(data)))
        .catch(() => { /* Caching is optional on restricted browsers. */ });
    }
    return verses;
  } catch (error) {
    if (signal.aborted || !('caches' in window)) throw error;
    const cached = await caches.open('tafayyu-verses-v1').then(cache => cache.match(url)).catch(() => null);
    if (!cached || signal.aborted) throw error;
    return read(await cached.json());
  }
}
