import { authorized } from '@/lib/authorization';
import { collection, recording } from '@/lib/audio';

export async function GET(req:Request) {
  if (!authorized(req)) return new Response('Unauthorized',{status:401});
  try {
    const {adminDb} = await import('@/lib/firebaseAdmin');
    const pages = [...await collection()];
    const map:Record<string,string> = {};
    for (let i=0; i<pages.length; i+=6) {
      await Promise.all(pages.slice(i,i+6).map(async ([id,href]) => {
        const audio = await recording(href,id);
        if (audio) map[id] = audio.mp3;
      }));
    }
    if (new Set(Object.values(map)).size !== 114) throw new Error('Incomplete collection');
    await adminDb.doc('recitations/yaldosry').set(map);
    return Response.json({success:true,count:114});
  } catch {
    return Response.json({error:'Map unchanged'},{status:503});
  }
}
