import { NextResponse } from 'next/server';
import { authorized } from '@/lib/authorization';

export const dynamic = 'force-dynamic'; // Required for cron jobs in Next.js

export async function GET(request: Request) {
  try {
    if (!authorized(request)) return new Response('Unauthorized', { status: 401 });
    const { adminDb, adminMessaging } = await import('@/lib/firebaseAdmin');

    const now = new Date();
    // 24 hours ago
    const cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Get users whose lastActive is older than 24 hours
    const usersSnapshot = await adminDb.collection('users')
      .where('lastActive', '<', cutoffDate)
      .get();

    const tokens: string[] = [];
    usersSnapshot.forEach((doc) => {
      const data = doc.data();
      if (data.token) {
        tokens.push(data.token);
      }
    });

    if (tokens.length === 0) {
      return NextResponse.json({ message: 'No users to remind today.', count: 0 });
    }

    let successCount = 0;
    let failureCount = 0;

    for (let i = 0; i < tokens.length; i += 500) {
      const batchTokens = tokens.slice(i, i + 500);
      const multicastMessage = {
        notification: {
          title: 'تفيُّؤ 🌿',
          body: 'لا تنسَ وردك اليومي من القرآن الكريم والتسبيح.',
        },
        tokens: batchTokens,
      };
      const response = await adminMessaging.sendEachForMulticast(multicastMessage);
      successCount += response.successCount;
      failureCount += response.failureCount;
    }

    return NextResponse.json({ 
      message: 'Reminders sent successfully.', 
      successCount, 
      failureCount 
    });

  } catch (error) {
    console.error('Error sending cron reminders:', error);
    return NextResponse.json({ error: 'Reminder delivery failed' }, { status: 500 });
  }
}
