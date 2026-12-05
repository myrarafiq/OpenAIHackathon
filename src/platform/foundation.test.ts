import { describe, expect, it } from 'vitest';
import { isSproutRequest } from '../contracts/validation';
import { createMockClient } from './mock-client';

describe('foundation transport boundary', () => {
  it.each([
    null, [], 'GET_SUMMARY',
    { schemaVersion: 2, requestId: 'test', type: 'GET_SUMMARY' },
    { schemaVersion: 1, requestId: '', type: 'GET_SUMMARY' },
    { schemaVersion: 1, requestId: 'test', type: 'ACTIVITY_EVENT' },
    { schemaVersion: 1, requestId: 'test', type: 'GET_SUMMARY', prompt: 'must not be accepted' },
    { schemaVersion: 1, requestId: 'test', type: 'GET_SUMMARY', tabId: 99 },
  ])('rejects malformed, unsupported or over-specified messages: %j', value => {
    expect(isSproutRequest(value)).toBe(false);
  });

  it('keeps fixtures isolated and always labels them demo', async () => {
    const client = createMockClient({ summary: { demo: false } });
    const summary = await client.getSummary();
    expect(summary.demo).toBe(true);
    summary.session.estimatedWh = 99;
    expect((await client.getSummary()).session.estimatedWh).toBe(0);
  });
});
