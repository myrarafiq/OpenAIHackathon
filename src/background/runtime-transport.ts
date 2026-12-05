import { RUNTIME_PORT } from '../contracts';
import type { RuntimePush, SproutError } from '../contracts';
import { isRuntimeRequest } from '../contracts/runtime-validation';
import { RuntimeService } from './runtime-service';
import { isRehearsalRequest } from '../contracts/rehearsal';

function trusted(sender: chrome.runtime.MessageSender) {
  if (sender.id !== chrome.runtime.id || !sender.url) return false;
  try {
    const url = new URL(sender.url);
    return sender.url.startsWith(chrome.runtime.getURL('')) ||
      (sender.tab?.id !== undefined && sender.frameId === 0 && url.origin === 'https://chatgpt.com');
  } catch { return false; }
}
function failure(error: unknown): SproutError {
  return error instanceof Error && error.message === 'INVALID_MESSAGE'
    ? { code: 'INVALID_MESSAGE', message: 'Posie could not apply that change. Check the settings and try again.', retryable: false }
    : { code: 'STORAGE_UNAVAILABLE', message: 'Posie could not access local settings. Try again.', retryable: true };
}
export function registerRuntimeTransport(service = new RuntimeService(chrome.storage.local)) {
  chrome.runtime.onMessage.addListener((message: unknown, sender, reply) => {
    if (!trusted(sender) || isRehearsalRequest(message)) return false;
    if (!isRuntimeRequest(message)) {
      reply({ schemaVersion: 1, requestId: '', ok: false, error: failure(new Error('INVALID_MESSAGE')) }); return false;
    }
    if (message.type === 'ACTIVITY_EVENT') {
      // Never accept arbitrary tab IDs or events from popup/extension pages or subframes.
      if (sender.tab?.id === undefined || sender.frameId !== 0 || !sender.url?.startsWith('https://chatgpt.com/')) {
        reply({ schemaVersion: 1, requestId: message.requestId, ok: false, error: failure(new Error('INVALID_MESSAGE')) }); return false;
      }
    }
    void service.execute(message, sender.tab?.id === undefined ? undefined : { tabId: sender.tab.id }).then(data => reply({ schemaVersion: 1, requestId: message.requestId, ok: true, data }),
      error => reply({ schemaVersion: 1, requestId: message.requestId, ok: false, error: failure(error) }));
    return true;
  });
  chrome.runtime.onConnect.addListener(port => {
    if (port.name !== RUNTIME_PORT || !trusted(port.sender ?? {})) { port.disconnect(); return; }
    let open = true;
    const send = (message: RuntimePush) => {
      if (!open) return;
      try { port.postMessage(message); } catch { open = false; unsubscribe(); }
    };
    const unsubscribe = service.listen(snapshot => send({ schemaVersion: 1, type: 'RUNTIME_SNAPSHOT', snapshot }));
    port.onDisconnect.addListener(() => { open = false; unsubscribe(); });
    void service.snapshot().then(snapshot => send({ schemaVersion: 1, type: 'RUNTIME_SNAPSHOT', snapshot }),
      error => send({ schemaVersion: 1, type: 'OPERATION_FAILED', error: failure(error) }));
  });
  // Prevent future content-script code from bypassing authoritative writes.
  void chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' }).catch(() => {});
}
