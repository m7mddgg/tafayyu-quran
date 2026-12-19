import { audioMap } from '@/lib/audio-map';

export async function GET() {
  return Response.json(await audioMap());
}
