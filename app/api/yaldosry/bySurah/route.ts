import { lookup, numberFor } from '@/lib/audio';

export async function GET(req:Request) {
  const id = numberFor(new URL(req.url).searchParams.get('name') ?? '');
  if (!id) return Response.json({error:'Invalid surah'}, {status:400});
  const result = await lookup(id).catch(() => null);
  return result ? Response.json(result) : Response.json({error:'Recording unavailable'}, {status:404});
}
