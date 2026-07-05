import { NextResponse } from 'next/server';

function normalizeArabic(s: string) {
  if (!s) return '';
  return s
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0600-\u0605\u06DD\u06DE\u06E9\u06FD\u06FE\uFD3E\uFD3F\uFD3C\uFD3D\u200C]/g, '')
    .replace(/[\u0621-\u063A\u0641-\u064A\u0660-\u0669\u06F0-\u06F9\s]+/g, (m) => m.trim())
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const reciter = searchParams.get('reciter');
  const surahName = searchParams.get('name') || '';
  const surahNum = searchParams.get('surah') || '';

  try {
    if (reciter === 'yasser_yt') {
      // Scrape yaldosry.com directly
      const collectionUrl = 'https://yaldosry.com/quran/c/215';
      const colRes = await fetch(collectionUrl, { next: { revalidate: 3600 } });
      const html = await colRes.text();

      const normTarget = normalizeArabic(surahName);
      const anchorRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
      let href: string | null = null;

      for (const m of html.matchAll(anchorRegex)) {
        const candidateHref = m[1];
        const inner = (m[2] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        const normInner = normalizeArabic(inner);
        if (normInner && normInner.indexOf(normTarget) !== -1) {
          href = candidateHref;
          break;
        }
      }

      if (href) {
        if (!href.startsWith('http')) href = 'https://yaldosry.com' + href;
        const pageRes = await fetch(href, { next: { revalidate: 3600 } });
        const pageHtml = await pageRes.text();
        const mp3Match = pageHtml.match(/<source[^>]+src=["']([^"']+\.mp3)["']/i) || pageHtml.match(/href=["']([^"']+\.mp3)["']/i);
        
        if (mp3Match && mp3Match[1]) {
          return NextResponse.redirect(mp3Match[1]);
        }
      }
      
      // Fallback archive search
      const archiveSearch = await fetch(`https://archive.org/advancedsearch.php?q=ياسر+الدوسري+${encodeURIComponent(surahName)}+تلاوة+خاشعة&fl[]=identifier&output=json`);
      const archiveData = await archiveSearch.json();
      if (archiveData?.response?.docs?.length > 0) {
        const id = archiveData.response.docs[0].identifier;
        const metadataRes = await fetch(`https://archive.org/metadata/${id}`);
        const metadata = await metadataRes.json();
        const mp3File = metadata?.files?.find((f: any) => f.name.endsWith('.mp3'));
        if (mp3File) {
          return NextResponse.redirect(`https://archive.org/download/${id}/${mp3File.name}`);
        }
      }
    }

    // Default fallback if we can't find anything dynamically
    return NextResponse.redirect(`https://server11.mp3quran.net/yasser/${String(surahNum).padStart(3, '0')}.mp3`);
  } catch (error) {
    console.error('Error fetching youtube/archive mp3:', error);
    return NextResponse.redirect(`https://server11.mp3quran.net/yasser/${String(surahNum).padStart(3, '0')}.mp3`);
  }
}
