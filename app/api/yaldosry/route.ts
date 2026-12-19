import { recording, validPage } from '@/lib/audio';

export async function GET(req:Request) {
  const href = validPage(new URL(req.url).searchParams.get('url') ?? '');
  if (!href) return Response.json({error:'Invalid page'}, {status:400});
  const result = await recording(href).catch(() => null);
  return result ? Response.json(result) : Response.json({error:'Recording unavailable'}, {status:404});
}
