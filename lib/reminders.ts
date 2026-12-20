type Operations = {
  count(): Promise<number>;
  tokens(): Promise<unknown[]>;
  send(tokens: string[]): Promise<{ successCount: number; failureCount: number }>;
};

// Configuration is the only way to enable delivery. Requests can only turn it off.
export async function runReminders(request: Request, operations: Operations) {
  const dryRun = process.env.REMINDERS_SEND_ENABLED !== 'true'
    || request.method !== 'GET' || new URL(request.url).searchParams.has('dryRun');

  if (dryRun) {
    const eligibleCount = await operations.count();
    return { dryRun: true, eligibleCount, successCount: 0, failureCount: 0 };
  }

  const entries = await operations.tokens();
  const tokens = [...new Set(entries.filter((token): token is string =>
    typeof token === 'string' && token.trim().length > 0
  ))];
  let successCount = 0;
  let failureCount = 0;
  for (let start = 0; start < tokens.length; start += 500) {
    const batch = await operations.send(tokens.slice(start, start + 500));
    successCount += batch.successCount;
    failureCount += batch.failureCount;
  }
  return {
    dryRun: false, successCount, failureCount,
    message: tokens.length ? 'Reminders processed.' : 'No users to remind today.',
  };
}
