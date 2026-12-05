import type { ActivityEvent, EnergySummary, StoredAttempt, Workload } from '../contracts';
import { emptyEnergy } from '../platform/defaults';

export const SESSION_IDLE_MS = 30 * 60_000;
export const RETENTION_MS = 30 * 24 * 60 * 60_000;
const MAX_ATTEMPTS = 2000;
// A fixed, versioned proxy. This does not validate the live adapter's workload.
export const PROFILE = { id: 'gpt4o-coarse-exchange', version: '1', whPerExchange: 0.3 } as const;

type Record = {
  attempt: StoredAttempt;
  lastObservedAt: number;
  events: ActivityEvent[];
};
export type Ledger = { schemaVersion: 1; records: Record[] };
export type AccountingContext = {
  // Supplied by the worker, never accepted from a page message. Rotate when a
  // browser tab lifetime ends; a recycled numeric tab ID must not reuse this.
  tabSessionId: string;
  enabled: boolean;
  now: number;
};
export type AccountingResult = {
  ledger: Ledger;
  disposition: 'recorded' | 'duplicate' | 'paused' | 'quarantined';
};
export const emptyLedger = (): Ledger => ({ schemaVersion: 1, records: [] });

export function localDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const conservativeWorkload = (a: Workload, b: Workload): Workload =>
  a === 'unsupported' || b === 'unsupported' ? 'unsupported' : a === 'text' && b === 'text' ? 'text' : 'unknown';

function validateEvent(event: ActivityEvent) {
  const keys = ['schemaVersion', 'eventId', 'attemptId', 'observedAt', 'kind', 'workload', 'explicitRegeneration'];
  if (!event || Object.keys(event).length !== keys.length || !keys.every(key => Object.hasOwn(event, key))
    || event.schemaVersion !== 1 || typeof event.eventId !== 'string' || !/^[\w-]{1,128}$/.test(event.eventId)
    || typeof event.attemptId !== 'string' || !/^[\w-]{1,128}$/.test(event.attemptId)
    || !Number.isSafeInteger(event.observedAt) || event.observedAt <= 0
    || !['attempt_started', 'attempt_completed', 'attempt_interrupted'].includes(event.kind)
    || !['text', 'unsupported', 'unknown'].includes(event.workload) || typeof event.explicitRegeneration !== 'boolean') {
    throw new Error('INVALID_EVENT');
  }
}

/** Pure transaction: persist the returned ledger atomically before publishing it.
 * Dates and estimates are frozen on settlement, never recomputed on reads. */
export function accountEvent(ledger: Ledger, event: ActivityEvent, context: AccountingContext,
  dateKey = localDateKey): AccountingResult {
  validateEvent(event);
  if (!/^[\w-]{1,128}$/.test(context.tabSessionId) || !Number.isSafeInteger(context.now)
    || event.observedAt > context.now + 5 * 60_000 || event.observedAt < context.now - RETENTION_MS) throw new Error('INVALID_EVENT');
  for (const record of ledger.records) {
    const previous = record.events.find(item => item.eventId === event.eventId);
    if (!previous) continue;
    if (record.attempt.tabSessionId !== context.tabSessionId
      || Object.keys(previous).some(key => previous[key as keyof ActivityEvent] !== event[key as keyof ActivityEvent])) throw new Error('EVENT_CONFLICT');
    return { ledger, disposition: 'duplicate' };
  }
  const existing = ledger.records.find(record => record.attempt.attemptId === event.attemptId
    && record.attempt.tabSessionId === context.tabSessionId);
  if (!context.enabled && !(event.kind === 'attempt_interrupted' && existing?.attempt.status === 'active')) {
    return { ledger, disposition: 'paused' };
  }
  if (event.kind === 'attempt_started') {
    if (existing) return { ledger, disposition: 'quarantined' };
    const records = pruneLedger(ledger, context.now).records;
    if (records.length >= MAX_ATTEMPTS) throw new Error('LEDGER_FULL');
    const tab = records.filter(record => record.attempt.tabSessionId === context.tabSessionId);
    const latest = tab.reduce<Record | undefined>((last, record) =>
      !last || record.lastObservedAt > last.lastObservedAt ? record : last, undefined);
    if (latest && event.observedAt < latest.lastObservedAt) return { ledger, disposition: 'quarantined' };
    const sessionId = latest && event.observedAt - latest.lastObservedAt < SESSION_IDLE_MS
      ? latest.attempt.sessionId : `${context.tabSessionId}:${event.attemptId}`;
    const attempt: StoredAttempt = { attemptId: event.attemptId, sessionId, tabSessionId: context.tabSessionId,
      startedAt: event.observedAt, status: 'active', workload: event.workload, explicitRegeneration: event.explicitRegeneration };
    return { disposition: 'recorded', ledger: { schemaVersion: 1,
      records: [...records, { attempt, lastObservedAt: event.observedAt, events: [{ ...event }] }] } };
  }
  if (!existing || existing.attempt.status !== 'active' || event.observedAt < existing.lastObservedAt
    || event.explicitRegeneration !== existing.attempt.explicitRegeneration) return { ledger, disposition: 'quarantined' };
  const workload = conservativeWorkload(existing.attempt.workload, event.workload);
  const eligible = event.kind === 'attempt_completed' && workload === 'text';
  const attempt: StoredAttempt = { ...existing.attempt, workload,
    status: event.kind === 'attempt_completed' ? 'completed' : 'interrupted',
    completedAt: event.observedAt, localDateKey: dateKey(event.observedAt),
    ...(eligible ? { estimatedWh: PROFILE.whPerExchange, profileId: PROFILE.id, profileVersion: PROFILE.version } : {}) };
  const next = { attempt, lastObservedAt: event.observedAt, events: [...existing.events, { ...event }] };
  return { disposition: 'recorded', ledger: { schemaVersion: 1,
    records: ledger.records.map(record => record === existing ? next : record) } };
}

export function summarizeAttempts(attempts: StoredAttempt[]): EnergySummary {
  const summary = emptyEnergy();
  let wh = 0;
  for (const attempt of attempts) {
    if (attempt.status === 'active') continue;
    if (attempt.status === 'interrupted') summary.interruptedAttempts++;
    if (attempt.workload === 'unsupported') summary.unsupportedAttempts++;
    if (attempt.workload === 'unknown') summary.unknownAttempts++;
    if (attempt.status === 'completed' && attempt.workload === 'text' && attempt.estimatedWh !== undefined) {
      summary.eligibleCompletedAttempts++;
      wh += attempt.estimatedWh;
    } else if (attempt.status === 'completed' && attempt.workload === 'text') summary.unknownAttempts++;
  }
  const gap = summary.interruptedAttempts + summary.unsupportedAttempts + summary.unknownAttempts > 0;
  summary.estimatedWh = gap && !summary.eligibleCompletedAttempts ? null : wh;
  summary.coverage = gap ? summary.eligibleCompletedAttempts ? 'partial' : 'none' : 'complete';
  return summary;
}

export function accountingView(ledger: Ledger, tabSessionId: string | null, today: string) {
  const tab = ledger.records.filter(record => record.attempt.tabSessionId === tabSessionId);
  const latest = tab.reduce<Record | undefined>((last, record) =>
    !last || record.lastObservedAt > last.lastObservedAt ? record : last, undefined);
  const attempts = tab.filter(record => record.attempt.sessionId === latest?.attempt.sessionId)
    .map(record => ({ ...record.attempt })).sort((a, b) => a.startedAt - b.startedAt || a.attemptId.localeCompare(b.attemptId));
  return { sessionId: latest?.attempt.sessionId ?? null, attempts,
    generationStatus: attempts.some(attempt => attempt.status === 'active') ? 'generating' as const : 'idle' as const,
    session: summarizeAttempts(attempts),
    today: summarizeAttempts(ledger.records.map(record => record.attempt).filter(attempt => attempt.localDateKey === today)) };
}

/** Call when a tab lifetime ends or is proven lost, not on ordinary MV3 suspension. */
export function interruptTab(ledger: Ledger, tabSessionId: string, now: number, dateKey = localDateKey): Ledger {
  return { schemaVersion: 1, records: ledger.records.map(record => {
    if (record.attempt.tabSessionId !== tabSessionId || record.attempt.status !== 'active') return record;
    const endedAt = Math.max(now, record.lastObservedAt);
    return { ...record, lastObservedAt: endedAt, attempt: { ...record.attempt, status: 'interrupted',
      completedAt: endedAt, localDateKey: dateKey(endedAt) } };
  }) };
}

export function pruneLedger(ledger: Ledger, now: number): Ledger {
  return { schemaVersion: 1, records: ledger.records.filter(record => record.lastObservedAt >= now - RETENTION_MS) };
}
