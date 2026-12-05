import { GUIDANCE_KEY, parseGuidance, validAction } from './storage';
import { transition } from './engine';

export function registerGuidance() {
  let queue: Promise<unknown> = Promise.resolve();
  chrome.runtime.onMessage.addListener((message: unknown, sender, reply) => {
    if (!message || typeof message !== 'object' || (message as { type?: string }).type !== 'GUIDANCE') return false;
    const request = message as { action?: unknown };
    if (sender.id !== chrome.runtime.id || Object.keys(message).length !== 2 || !validAction(request.action)) { reply({ ok: false }); return false; }
    const action = request.action;
    const operation = queue.then(async () => {
      const stored = await chrome.storage.local.get(GUIDANCE_KEY);
      const result = transition(parseGuidance(stored[GUIDANCE_KEY]), action);
      if (action.kind !== 'read') await chrome.storage.local.set({ [GUIDANCE_KEY]: result.state });
      reply({ ok: true, data: result });
    });
    queue = operation.catch(() => reply({ ok: false }));
    return true;
  });
}
