import { withUIRuntime } from './ui-client';
import type { PlatformClient, RequestData, RequestKind, SproutRequest, SproutResponse } from '../contracts';

export function createChromeClient(): PlatformClient {
  async function request<K extends RequestKind>(type: K): Promise<RequestData[K]> {
    const message: SproutRequest = { schemaVersion: 1, requestId: crypto.randomUUID(), type };
    const response: SproutResponse<RequestData[K]> | undefined = await chrome.runtime.sendMessage(message);
    if (!response || response.schemaVersion !== 1 || response.requestId !== message.requestId) {
      throw new Error('Sprout could not connect. Reload the extension and try again.');
    }
    if (!response.ok) throw new Error(response.error.message);
    return response.data;
  }
  return withUIRuntime({ getSummary: () => request('GET_SUMMARY'), getSettings: () => request('GET_SETTINGS') });
}
