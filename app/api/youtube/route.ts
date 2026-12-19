import { numberFor } from '@/lib/audio';
import { audioMap } from '@/lib/audio-map';

export async function GET(req:Request) {
  const params = new URL(req.url).searchParams;
  const id = params.has('surah') ? Number(params.get('surah')) : numberFor(params.get('name') ?? '');
  if (!Number.isInteger(id) || id < 1 || id > 114) return new Response('Invalid surah',{status:400});
  const audio = params.get('reciter') === 'yasser_yt' ? (await audioMap())[id] : null;
  return Response.redirect(audio ?? 'https://server11.mp3quran.net/yasser/' + String(id).padStart(3,'0') + '.mp3',307);
}
