import { NextResponse } from 'next/server';
import { adminDb, adminMessaging } from '@/lib/firebaseAdmin';

export const dynamic = 'force-dynamic'; // Required for cron jobs in Next.js

export async function GET(request: Request) {
  try {
    // Check for authorization header if using Vercel Cron (Optional but recommended)
    // const authHeader = request.headers.get('authorization');
    // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    //   return new Response('Unauthorized', { status: 401 });
    // }

    const now = new Date();
    // 24 hours ago
    const cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Get users whose lastActive is older than 24 hours
    const usersSnapshot = await adminDb.collection('users')
      .where('lastActive', '<', cutoffDate)
      .get();

    const tokens: string[] = [];
    usersSnapshot.forEach((doc: any) => {
      const data = doc.data();
      if (data.token) {
        tokens.push(data.token);
      }
    });

    if (tokens.length === 0) {
      return NextResponse.json({ message: 'No users to remind today.', count: 0 });
    }

    // Firebase FCM can send max 500 messages per multicast
    // We will just send to all collected tokens for now (batching if needed later)
    const messages = tokens.map(token => ({
      notification: {
        title: 'تفيُّؤ 🌿',
        body: 'لا تنسَ وردك اليومي من القرآن الكريم والتسبيح.',
      },
      token: token,
    }));

    let successCount = 0;
    let failureCount = 0;

    // Send all messages
    // To handle properly, we should use sendEachForMulticast if it's the exact same message,
    // but mapping over them is fine for a small batch.
    const messageBatches = [];
    for (let i = 0; i < tokens.length; i += 500) {
      const batchTokens = tokens.slice(i, i + 500);
      const multicastMessage = {
        notification: {
          title: 'تفيُّؤ 🌿',
          body: 'لا تنسَ وردك اليومي من القرآن الكريم والتسبيح.',
        },
        tokens: batchTokens,
      };
      messageBatches.push(adminMessaging.sendEachForMulticast(multicastMessage));
    }

    const results = await Promise.all(messageBatches);
    
    results.forEach((response: any) => {
      successCount += response.successCount;
      failureCount += response.failureCount;
    });

    return NextResponse.json({ 
      message: 'Reminders sent successfully.', 
      successCount, 
      failureCount 
    });

  } catch (error: any) {
    console.error('Error sending cron reminders:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
