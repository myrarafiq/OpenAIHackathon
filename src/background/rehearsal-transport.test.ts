import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerRehearsalTransport } from './rehearsal-transport';

afterEach(() => vi.unstubAllGlobals());

describe('rehearsal sender boundary', () => {
  it('rejects tab and foreign senders and persists only an isolated demo ledger', async () => {
    let listener: (message: unknown, sender: chrome.runtime.MessageSender, reply: (value: unknown) => void) => boolean = () => false;
    const stored: Record<string, unknown> = {};
    vi.stubGlobal('chrome', {
      runtime: { id: 'sprout-test', getURL: (path: string) => `chrome-extension://sprout-test/${path}`,
        onMessage: { addListener: (callback: typeof listener) => { listener = callback; } } },
      storage: { session: { get: async () => structuredClone(stored),
        set: async (value: Record<string, unknown>) => Object.assign(stored, value) } },
    });
    registerRehearsalTransport();
    const request = (action: string) => ({ type: 'REHEARSAL', action, requestId: 'test-1' });
    const sender = { id: 'sprout-test', url: 'chrome-extension://sprout-test/popup.html?rehearsal' };
    expect(listener(request('start'), { ...sender, tab: { id: 1 } as chrome.tabs.Tab }, vi.fn())).toBe(false);
    expect(listener(request('start'), { ...sender, id: 'foreign' }, vi.fn())).toBe(false);
    const send = (action: string) => new Promise<unknown>(resolve => {
      expect(listener(request(action), sender, resolve)).toBe(true);
    });
    await send('reset'); await send('start'); await send('complete');
    expect(await send('replay')).toMatchObject({ requestId: 'test-1', summary: {
      demo: true, session: { estimatedWh: .3, eligibleCompletedAttempts: 1 },
    } });
    expect(Object.keys(stored)).toEqual(['sprout.demo.rehearsal.v1']);
  });
});
