import { NextResponse } from 'next/server';
import { authorized } from '@/lib/authorization';
import { runReminders } from '@/lib/reminders';

export const dynamic = 'force-dynamic'; // Required for cron jobs in Next.js

export async function GET(request: Request) {
  try {
    if (!authorized(request)) return new Response('Unauthorized', { status: 401 });
    const { adminDb, adminMessaging } = await import('@/lib/firebaseAdmin');

    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const eligible = adminDb.collection('users').where('lastActive', '<', cutoff);
    const result = await runReminders(request, {
      count: async () => (await eligible.count().get()).data().count,
      tokens: async () => {
        const snapshot = await eligible.select('token').get();
        return snapshot.docs.map(doc => doc.get('token') as unknown);
      },
      send: tokens => adminMessaging.sendEachForMulticast({
        notification: {
          title: 'تفيُّؤ 🌿',
          body: 'لا تنسَ وردك اليومي من القرآن الكريم والتسبيح.',
        },
        tokens,
      }),
    });
    if (result.dryRun) console.info('Reminder check passed. Delivery disabled. No messages sent.');
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Reminder job failed');
    return NextResponse.json({ error: 'Reminder job failed' }, { status: 500 });
  }
}
