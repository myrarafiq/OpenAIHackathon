// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockClient } from '../platform/mock-client';
import type { PlatformClient } from '../contracts';
import { useRuntime } from './useScopedRuntime';

let dispose = () => {};
afterEach(() => { act(() => dispose()); document.body.replaceChildren(); vi.unstubAllGlobals(); });

async function mount(client: PlatformClient) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  let state: ReturnType<typeof useRuntime>;
  function Harness() { state = useRuntime(client, 'active-tab'); return null; }
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); dispose = () => root.unmount();
  await act(async () => { root.render(<Harness/>); });
  return () => state!;
}

describe('UI runtime state lifecycle', () => {
  it('updates from subscriptions and pauses only after the client acknowledges', async () => {
    const client = createMockClient({ settings: { enabled: true, onboardingCompleted: true } });
    const state = await mount(client);
    await act(async () => { await state().toggleObservation(); });
    expect(state().snapshot?.settings.enabled).toBe(false);
    const snapshot = await client.getSnapshot!('active-tab');
    await act(async () => { client.setDemoSnapshot({ ...snapshot, summary: { ...snapshot.summary, sessionId: 'other-tab' } }); });
    expect(state().snapshot?.summary.sessionId).toBe('other-tab');
  });
  it('keeps the prior setting when mutation fails and surfaces an actionable error', async () => {
    const client = createMockClient({ settings: { enabled: true, onboardingCompleted: true } });
    client.setObservation = vi.fn().mockRejectedValue(new Error('Storage failure'));
    const state = await mount(client);
    await act(async () => { await state().toggleObservation(); });
    expect(state().snapshot?.settings.enabled).toBe(true);
    expect(state().error).toContain('not changed');
  });
  it('unsubscribes on unmount and preserves totals on stream disconnect', async () => {
    const client = createMockClient();
    const off = vi.fn(); let disconnect = () => {};
    client.subscribeUI = (_scope, _next, onDisconnect) => { disconnect = onDisconnect; return off; };
    const state = await mount(client);
    await act(async () => { disconnect(); });
    expect(state().snapshot).not.toBeNull();
    expect(state().error).toContain('Refresh to reconnect');
    act(() => dispose()); dispose = () => {};
    expect(off).toHaveBeenCalledOnce();
  });
});
