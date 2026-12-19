import names from '../data/surah-names.json';
import index from '../data/surahs.json';
import { findNumber, validPage, mediaUrl } from './recording';

export { validPage };
const site = 'https://yaldosry.com';

export function numberFor(name:string) {
  return findNumber(names, name) || findNumber(index.map(surah => surah.name), name);
}

async function html(url:string) {
  const response = await fetch(url,{redirect:'error',signal:AbortSignal.timeout(6000),next:{revalidate:3600}});
  if (!response.ok) throw new Error('Audio source unavailable');
  return response.text();
}

export async function collection() {
  const source = await html(site + '/quran/c/215');
  const pages = new Map<number,string>();
  for (const [,link,label] of source.matchAll(/<a\s[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = validPage(link);
    const id = numberFor(label.replace(/<[^>]+>/g,'').split('|')[0]);
    if (href && id) pages.set(id,href);
  }
  return pages;
}

export async function recording(link:string, id?:number) {
  const href = validPage(link);
  if (!href) return null;
  const page = await html(href);
  const name = page.match(/<title>([^|<]+)/i)?.[1] ?? '';
  if (id && numberFor(name) !== id) return null;
  const mp3 = mediaUrl(page.match(/<source[^>]+src=["']([^"']+)["']/i)?.[1]);
  return mp3 ? {mp3,href} : null;
}

export async function lookup(id:number) {
  const href = (await collection()).get(id);
  return href ? recording(href,id) : null;
}
