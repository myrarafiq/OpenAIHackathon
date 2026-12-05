import { validActivityEvent } from '../contracts/activity-validation';
import type { ActivityEvent } from '../contracts';
import type { ActivityReceipt } from '../contracts/activity-validation';
export const JOURNAL_KEY = 'sprout.activityJournal.v1';
export const ACTIVITY_CUTOFF_KEY = 'sprout.activityClearedAt.v1';
export const MAX_JOURNAL_EVENTS = 2000;
const retention = 30 * 86400000;
export type JournalEntry = { event: ActivityEvent; tabId: number; receivedAt: number; quarantined: boolean };
export type Journal = { schemaVersion: 1; entries: JournalEntry[] };

export function validJournal(value: unknown): value is Journal {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const journal = value as Journal;
  return Object.keys(journal).length === 2 && journal.schemaVersion === 1 && Array.isArray(journal.entries)
    && journal.entries.length <= MAX_JOURNAL_EVENTS && journal.entries.every(entry => entry && typeof entry === 'object'
      && Object.keys(entry).length === 4 && validActivityEvent(entry.event)
      && Number.isSafeInteger(entry.tabId) && entry.tabId >= 0
      && Number.isSafeInteger(entry.receivedAt) && entry.receivedAt > 0 && typeof entry.quarantined === 'boolean');
}

export function appendActivity(journal: Journal, event: ActivityEvent, tabId: number, enabled: boolean, now = Date.now()): { journal: Journal; receipt: ActivityReceipt; changed: boolean } {
  if (event.observedAt < now - retention || event.observedAt > now + 300000) throw new Error('INVALID_MESSAGE');
  const entries = journal.entries.filter(entry => now - entry.receivedAt < retention);
  const prior = entries.find(entry => entry.event.eventId === event.eventId);
  if (prior) {
    if (prior.tabId !== tabId || !Object.entries(event).every(([key, value]) => prior.event[key as keyof ActivityEvent] === value)) throw new Error('INVALID_MESSAGE');
    return { journal, receipt: { disposition: 'duplicate' }, changed: false };
  }
  const attempt = entries.filter(entry => entry.tabId === tabId && entry.event.attemptId === event.attemptId && !entry.quarantined);
  const started = attempt.some(entry => entry.event.kind === 'attempt_started');
  const settled = attempt.some(entry => entry.event.kind !== 'attempt_started');
  // A global pause can still close an already-recorded active attempt.
  if (!enabled && !(event.kind === 'attempt_interrupted' && started && !settled)) {
    return { journal, receipt: { disposition: 'paused' }, changed: false };
  }
  const quarantined = settled || (event.kind === 'attempt_started' ? started : !started);
  if (entries.length >= MAX_JOURNAL_EVENTS) throw new Error('JOURNAL_FULL');
  return { journal: { schemaVersion: 1, entries: [...entries, { event: { ...event }, tabId, receivedAt: now, quarantined }] },
    receipt: { disposition: quarantined ? 'quarantined' : 'recorded' }, changed: true };
}
