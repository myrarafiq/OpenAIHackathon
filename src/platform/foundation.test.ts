import { describe, expect, it } from 'vitest';
import { handleRequest } from '../background/handler';
import { isSproutRequest } from '../contracts/validation';
import { createMockClient } from './mock-client';

describe('foundation transport boundary', () => {
  it('correlates summary responses and leaves observation disabled', () => {
    const result = handleRequest({ schemaVersion: 1, requestId: 'test-1', type: 'GET_SUMMARY' });
    expect(result).toMatchObject({ ok: true, requestId: 'test-1', data: {
      observationStatus: 'paused', sessionId: null, demo: false,
    } });
    expect(handleRequest({ schemaVersion: 1, requestId: 'test-2', type: 'GET_SETTINGS' }))
      .toMatchObject({ ok: true, data: { enabled: false, onboardingCompleted: false } });
  });

  it.each([
    null, [], 'GET_SUMMARY',
    { schemaVersion: 2, requestId: 'test', type: 'GET_SUMMARY' },
    { schemaVersion: 1, requestId: '', type: 'GET_SUMMARY' },
    { schemaVersion: 1, requestId: 'test', type: 'ACTIVITY_EVENT' },
    { schemaVersion: 1, requestId: 'test', type: 'GET_SUMMARY', prompt: 'must not be accepted' },
    { schemaVersion: 1, requestId: 'test', type: 'GET_SUMMARY', tabId: 99 },
  ])('rejects malformed, unsupported or over-specified messages: %j', value => {
    expect(isSproutRequest(value)).toBe(false);
    expect(handleRequest(value)).toMatchObject({ ok: false, error: { code: 'INVALID_MESSAGE' } });
  });

  it('keeps fixtures isolated and always labels them demo', async () => {
    const client = createMockClient({ summary: { demo: false } });
    const summary = await client.getSummary();
    expect(summary.demo).toBe(true);
    summary.session.estimatedWh = 99;
    expect((await client.getSummary()).session.estimatedWh).toBe(0);
  });
});
