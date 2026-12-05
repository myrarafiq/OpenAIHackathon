import { afterEach, describe, expect, it, vi } from 'vitest';
import { createActivityDelivery, sendActivityEvent } from './activity-client';
import type { ActivityEvent } from '../contracts';
const event: ActivityEvent = { schemaVersion: 1, eventId: 'event-1', attemptId: 'attempt-1', observedAt: Date.now(), kind: 'attempt_started', workload: 'unknown', explicitRegeneration: false };
afterEach(() => vi.unstubAllGlobals());
describe('bounded activity delivery', () => {
  it('retries the same event ID and preserves start-before-terminal order', async () => {
    const received: string[] = []; let first = true;
    const send = vi.fn(async (value: ActivityEvent) => { received.push(value.eventId); if (first) { first = false; throw new Error('lost ack'); } });
    const delivery = createActivityDelivery(send, vi.fn());
    const started = delivery(event); const terminal = delivery({ ...event, eventId: 'event-2', kind: 'attempt_completed' });
    await started; await terminal;
    expect(received).toEqual(['event-1','event-1','event-2']);
  });
  it('fails closed after repeated errors and drops later queued events', async () => {
    const failed = vi.fn(); const send = vi.fn(async () => { throw new Error('storage failed'); });
    const delivery = createActivityDelivery(send, failed);
    await delivery(event); await delivery({ ...event, eventId: 'event-2' });
    expect(send).toHaveBeenCalledTimes(2); expect(failed).toHaveBeenCalledOnce();
  });
  it('requires a correlated successful acknowledgment', async () => {
    vi.stubGlobal('chrome', { runtime: { sendMessage: vi.fn().mockResolvedValue({ schemaVersion: 1, requestId: 'wrong', ok: true, data: { disposition: 'recorded' } }) } });
    await expect(sendActivityEvent(event)).rejects.toThrow('Activity delivery unavailable');
  });
});
