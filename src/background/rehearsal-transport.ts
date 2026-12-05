import { isRehearsalRequest } from '../contracts/rehearsal';
import { emptyRehearsal, reduceRehearsal, rehearsalSummary } from './rehearsal';
import type { RehearsalState } from '../contracts/rehearsal';

const key = 'sprout.demo.rehearsal.v1';
let queue: Promise<unknown> = Promise.resolve();

export function registerRehearsalTransport() {
  chrome.runtime.onMessage.addListener((message: unknown, sender, reply) => {
    if (!isRehearsalRequest(message)) return false;
    // Only the packaged extension rehearsal page may mutate this isolated ledger.
    const rehearsalPage = chrome.runtime.getURL('popup.html');
    if (sender.id !== chrome.runtime.id || sender.tab
      || (sender.url !== rehearsalPage && sender.url !== `${rehearsalPage}?rehearsal`)) return false;
    const operation = queue.then(async () => {
      const stored = await chrome.storage.session.get(key);
      const state = (stored[key] as RehearsalState | undefined) ?? emptyRehearsal();
      const next = reduceRehearsal(state, message.action);
      await chrome.storage.session.set({ [key]: next });
      reply({ requestId: message.requestId, summary: rehearsalSummary(next) });
    });
    queue = operation.catch(() => { reply({ requestId: message.requestId, error: 'Demo storage unavailable. Reload and retry.' }); });
    return true;
  });
}
