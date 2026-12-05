import { RUNTIME_PORT } from '../contracts';
import type { RuntimeClient, RuntimeRequest, RuntimePush, SproutError, SproutResponse } from '../contracts';
const connectionError = (): SproutError => ({ code: 'UNKNOWN_ERROR', message: 'Sprout lost its connection. Reload the extension or try again.', retryable: true });
export function createChromeClient(): RuntimeClient {
  async function request<T>(type: RuntimeRequest['type'], patch?: unknown): Promise<T> {
    const message = { schemaVersion: 1, requestId: crypto.randomUUID(), type, ...(patch !== undefined ? { patch } : {}) };
    const response: SproutResponse<T> | undefined = await chrome.runtime.sendMessage(message);
    if (!response || response.schemaVersion !== 1 || response.requestId !== message.requestId) throw new Error(connectionError().message);
    if (!response.ok) throw Object.assign(new Error(response.error.message), { sproutError: response.error });
    return response.data;
  }
  const client: RuntimeClient = {
    getCapabilities: () => request('GET_CAPABILITIES'),
    getSnapshot: () => request('GET_RUNTIME_SNAPSHOT'),
    async setObservation(enabled,scope) {await client.updateSettings({enabled});return client.getSnapshot(scope);},
    subscribeUI: (_scope,next,lost) => client.subscribe(snapshot=>next(snapshot),()=>lost()),
    getSummary: () => request('GET_SUMMARY'), getSettings: () => request('GET_SETTINGS'),
    updateSettings: patch => request('UPDATE_SETTINGS', patch), getPetPreferences: () => request('GET_PET_PREFERENCES'),
    updatePetPreferences: patch => request('UPDATE_PET_PREFERENCES', patch),
    clearLocalData: () => request('CLEAR_LOCAL_DATA'), resetExtension: () => request('RESET_EXTENSION'),
    subscribe(onSnapshot, onError) {
      let closed = false;
      let port: chrome.runtime.Port | undefined;
      let retries = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let watchdog: ReturnType<typeof setTimeout> | undefined;
      let cleanup = () => {};
      function lost() {
        if (closed) return;
        clearTimeout(watchdog); cleanup(); port?.disconnect(); port = undefined;
        onError(connectionError());
        if (retries < 3) timer = setTimeout(connect, [100, 500, 2000][retries++]);
      }
      function connect() {
        if (closed) return;
        try {
          const current = chrome.runtime.connect({ name: RUNTIME_PORT }); port = current;
          const disconnected = () => { void chrome.runtime.lastError; lost(); };
          const message = (value: RuntimePush) => {
            if (closed || value?.schemaVersion !== 1) return;
            if (value.type === 'RUNTIME_SNAPSHOT' && value.snapshot?.settings && value.snapshot?.petPreferences && value.snapshot?.summary) {
              clearTimeout(watchdog); retries = 0; onSnapshot(value.snapshot);
            } else if (value.type === 'OPERATION_FAILED') onError(value.error);
          };
          cleanup = () => { current.onMessage.removeListener(message); current.onDisconnect.removeListener(disconnected); };
          current.onMessage.addListener(message); current.onDisconnect.addListener(disconnected);
          watchdog = setTimeout(lost, 3000);
        } catch { lost(); }
      }
      connect();
      return () => { closed = true; clearTimeout(timer); clearTimeout(watchdog); cleanup(); port?.disconnect(); };
    },
  };
  return client;
}
