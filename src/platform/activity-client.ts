import type { ActivityEvent, SproutResponse } from '../contracts';
import type { ActivityReceipt } from '../contracts/activity-validation';

export async function sendActivityEvent(event: ActivityEvent): Promise<ActivityReceipt> {
  const requestId = crypto.randomUUID();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const response = await Promise.race([
      chrome.runtime.sendMessage({ schemaVersion: 1, requestId, type: 'ACTIVITY_EVENT', event }),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('Activity delivery timed out')), 5000); }),
    ]) as SproutResponse<ActivityReceipt> | undefined;
    if (!response || response.schemaVersion !== 1 || response.requestId !== requestId || !response.ok
      || !['recorded','duplicate','paused','quarantined'].includes(response.data.disposition)) throw new Error('Activity delivery unavailable');
    return response.data;
  } finally { clearTimeout(timer); }
}

/** Bounded, ordered delivery. Retry an unacknowledged event once using its stable ID. */
export function createActivityDelivery(send: (event: ActivityEvent) => Promise<unknown>, failed: () => void) {
  let queue = Promise.resolve(); let waiting = 0; let stopped = false;
  return (event: ActivityEvent) => {
    if (stopped) return;
    if (waiting >= 100) { stopped = true; failed(); return; }
    waiting++;
    queue = queue.then(async () => {
      if (stopped) return;
      try { await send(event); }
      catch { await send(event); }
    }).catch(() => { if (!stopped) { stopped = true; failed(); } }).finally(() => { waiting--; });
    return queue;
  };
}
