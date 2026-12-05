import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockClient } from './mock-client';
import { withUIRuntime } from './ui-client';
import { READ_ONLY_CAPABILITIES } from '../contracts/ui-runtime';
import { defaultSettings, foundationSummary } from './defaults';

afterEach(() => vi.unstubAllGlobals());
describe('UI runtime bridge', () => {
  it('preserves the read-only runtime without claiming unavailable capabilities', async () => {
    vi.stubGlobal('chrome', { runtime: { sendMessage: vi.fn().mockResolvedValue({ ok: false, error: { code: 'INVALID_MESSAGE' } }) } });
    const client = withUIRuntime({getSummary:async()=>foundationSummary(),getSettings:async()=>defaultSettings()});
    expect(await client.getCapabilities!()).toEqual(READ_ONLY_CAPABILITIES);
  });
  it('does not disguise a disconnected worker as a read-only capability response', async () => {
    vi.stubGlobal('chrome', { runtime: { sendMessage: vi.fn().mockRejectedValue(new Error('Disconnected')) } });
    await expect(withUIRuntime({getSummary:async()=>foundationSummary(),getSettings:async()=>defaultSettings()}).getCapabilities!()).rejects.toThrow('Disconnected');
  });
  it('sends active-tab scope without trusting an arbitrary tab ID and correlates replies', async () => {
    const send = vi.fn(async message => ({ schemaVersion: 1, requestId: message.requestId, ok: true, data: { summary: foundationSummary(), settings: defaultSettings() } }));
    vi.stubGlobal('chrome', { runtime: { sendMessage: send } });
    await withUIRuntime({getSummary:async()=>foundationSummary(),getSettings:async()=>defaultSettings()}).getSnapshot!('active-tab');
    expect(send.mock.calls[0][0]).toMatchObject({ type: 'GET_UI_SNAPSHOT', scope: 'active-tab' });
    expect(send.mock.calls[0][0]).not.toHaveProperty('tabId');
  });
  it('publishes demo pause/resume snapshots and cleans up subscriptions', async () => {
    const client = createMockClient({ settings: { enabled: true, onboardingCompleted: true } });
    const listener = vi.fn();
    const off = client.subscribeUI!('active-tab', listener, vi.fn());
    await client.setObservation!(false, 'active-tab');
    expect(listener.mock.lastCall?.[0]).toMatchObject({ settings: { enabled: false }, summary: { observationStatus: 'paused', demo: true } });
    off(); const count = listener.mock.calls.length;
    await client.setObservation!(true, 'active-tab');
    expect(listener).toHaveBeenCalledTimes(count);
  });
  it('sends the subscription scope and removes port listeners on cleanup', () => {
    const port = { postMessage: vi.fn(), disconnect: vi.fn(),
      onMessage: { addListener: vi.fn(), removeListener: vi.fn() },
      onDisconnect: { addListener: vi.fn(), removeListener: vi.fn() } };
    vi.stubGlobal('chrome', { runtime: { connect: vi.fn(() => port) } });
    const next = vi.fn(); const lost = vi.fn();
    const off = withUIRuntime({getSummary:async()=>foundationSummary(),getSettings:async()=>defaultSettings()}).subscribeUI!('active-tab', next, lost);
    expect(port.postMessage).toHaveBeenCalledWith({ type: 'SUBSCRIBE_UI', schemaVersion: 1, scope: 'active-tab' });
    const listener = port.onMessage.addListener.mock.calls[0][0];
    listener({ type: 'UI_SNAPSHOT', snapshot: { summary: foundationSummary(), settings: defaultSettings() } });
    expect(next).toHaveBeenCalledOnce();
    off();
    expect(port.onMessage.removeListener).toHaveBeenCalledWith(listener);
    expect(port.onDisconnect.removeListener).toHaveBeenCalledWith(lost);
    expect(port.disconnect).toHaveBeenCalledOnce();
  });
  it('requires onboarding before enablement even in the mock client', async () => {
    await expect(createMockClient().setObservation!(true, 'sender-tab')).rejects.toThrow('onboarding');
  });
});
