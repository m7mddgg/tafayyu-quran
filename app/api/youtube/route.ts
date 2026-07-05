import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const reciter = searchParams.get('reciter');
  const surahName = searchParams.get('name') || '';
  const surahNum = searchParams.get('surah') || '';

  try {
    if (reciter === 'yasser_yt') {
      // Use existing yaldosry API
      const yaldosryUrl = new URL('/api/yaldosry/bySurah', req.url);
      yaldosryUrl.searchParams.set('name', surahName);
      const res = await fetch(yaldosryUrl.toString());
      if (res.ok) {
        const data = await res.json();
        if (data.mp3) {
          return NextResponse.redirect(data.mp3);
        }
      }
      
      // Fallback if not found on yaldosry.com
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

    if (reciter === 'shahat_yt') {
      // For YouTube/Rare recitations, search archive
      const query = `محمود الشحات ${surahName}`;

      const archiveSearch = await fetch(`https://archive.org/advancedsearch.php?q=title:(${encodeURIComponent(query)})+AND+mediatype:audio&fl[]=identifier&output=json`);
      const archiveData = await archiveSearch.json();
      
      if (archiveData?.response?.docs?.length > 0) {
        const id = archiveData.response.docs[0].identifier;
        const metadataRes = await fetch(`https://archive.org/metadata/${id}`);
        const metadata = await metadataRes.json();
        const mp3File = metadata?.files?.find((f: any) => f.name.endsWith('.mp3'));
        
        if (mp3File) {
          return NextResponse.redirect(`https://archive.org/download/${id}/${mp3File.name}`);
        }
      } else {
         // Fallback to the standard recitation if no rare one is found for this specific surah
         return NextResponse.redirect(`https://archive.org/download/Mahmoud-Shahat-Anwar/${String(surahNum).padStart(3, '0')}.mp3`);
      }
    }

    // Default fallback if we can't find anything dynamically
    return NextResponse.redirect(`https://server11.mp3quran.net/yasser/${String(surahNum).padStart(3, '0')}.mp3`);
  } catch (error) {
    console.error('Error fetching youtube/archive mp3:', error);
    return NextResponse.redirect(`https://server11.mp3quran.net/yasser/${String(surahNum).padStart(3, '0')}.mp3`);
  }
}
