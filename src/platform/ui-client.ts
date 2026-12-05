import type { PlatformClient, SproutResponse } from '../contracts';
import { READ_ONLY_CAPABILITIES } from '../contracts/ui-runtime';
import type { UICapabilities, UICommand, UISnapshot, UIStreamMessage } from '../contracts/ui-runtime';

// Kept separate from the legacy transport to preserve existing background behavior.
export function withUIRuntime(client: PlatformClient): PlatformClient {
  // S2 clients already implement the agreed protocol; retain this bridge only
  // for older read-only clients without replacing the authoritative stream.
  if(client.getCapabilities && client.getSnapshot && client.subscribeUI) return client;
  async function send<T>(body: UICommand): Promise<T> {
    const message = { ...body, schemaVersion: 1, requestId: crypto.randomUUID() };
    const reply = await chrome.runtime.sendMessage(message) as SproutResponse<T> | undefined;
    if (reply && !reply.ok && reply.error.code === 'INVALID_MESSAGE') throw new Error('UI_API_UNSUPPORTED');
    if (!reply || reply.schemaVersion !== 1 || reply.requestId !== message.requestId) throw new Error('Could not reach Sprout. Retry the connection.');
    if (!reply.ok) throw new Error(reply.error.message);
    return reply.data;
  }
  return { ...client,
    getCapabilities: async () => {
      try {
        const capabilities = await send<UICapabilities>({ type: 'GET_UI_CAPABILITIES' });
        if (!capabilities || Object.keys(READ_ONLY_CAPABILITIES).some(key => typeof capabilities[key as keyof UICapabilities] !== 'boolean')) throw new Error('Invalid capabilities response');
        return capabilities;
      }
      catch (error) {
        if (error instanceof Error && error.message === 'UI_API_UNSUPPORTED') return { ...READ_ONLY_CAPABILITIES };
        throw error;
      }
    },
    getSnapshot: scope => send<UISnapshot>({ type: 'GET_UI_SNAPSHOT', scope }),
    setObservation: (enabled, scope) => send<UISnapshot>({ type: 'SET_OBSERVATION', enabled, scope }),
    subscribeUI: (scope, onSnapshot, onDisconnect) => {
      const port = chrome.runtime.connect({ name: 'sprout-ui-v1' });
      const listener = (message: UIStreamMessage) => {
        if (message?.type === 'UI_SNAPSHOT' && message.snapshot?.summary && message.snapshot?.settings) onSnapshot(message.snapshot);
      };
      port.onMessage.addListener(listener);
      port.onDisconnect.addListener(onDisconnect);
      port.postMessage({ type: 'SUBSCRIBE_UI', schemaVersion: 1, scope });
      return () => {
        port.onMessage.removeListener(listener);
        port.onDisconnect.removeListener(onDisconnect);
        port.disconnect();
      };
    },
  };
}
