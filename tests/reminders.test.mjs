import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runReminders } from '../lib/reminders.ts';

const target = 'https://example.org/api/cron/reminders';
const checkOnly = {
  count: async () => 3,
  tokens: async () => assert.fail('Unexpected device token access'),
  send: async () => assert.fail('Unexpected delivery'),
};

test('default cron is count only and a query string cannot enable delivery', async () => {
  for (const value of [undefined, '', 'false', '1', 'TRUE']) {
    if (value === undefined) delete process.env.REMINDERS_SEND_ENABLED;
    else process.env.REMINDERS_SEND_ENABLED = value;
    const result = await runReminders(new Request(target + '?send=true'), checkOnly);
    assert.deepEqual(result, {dryRun: true, eligibleCount: 3, successCount: 0, failureCount: 0});
  }
});

test('explicit dry run and HEAD never access tokens even with delivery enabled', async () => {
  process.env.REMINDERS_SEND_ENABLED = 'true';
  for (const request of [new Request(target + '?dryRun=1'),new Request(target, {method:'HEAD'})]) {
    const result = await runReminders(request, checkOnly);
    assert.equal(result.dryRun, true);
  }
});

test('only a mock receives batches in the opt-in delivery test', async () => {
  process.env.REMINDERS_SEND_ENABLED = 'true';
  const batches = [];
  const result = await runReminders(new Request(target), {
    count: async () => assert.fail(),
    tokens: async () => [...Array.from({length:501}, (_,i) => 'mock-' + i), 'mock-1', 0, null, ''],
    send: async tokens => {
      batches.push(tokens.length);
      return {successCount:tokens.length,failureCount:0};
    }
  });
  assert.deepEqual(batches,[500,1]);
  assert.equal(result.successCount,501);
});
