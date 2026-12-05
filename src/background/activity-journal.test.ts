import { describe, expect, it } from 'vitest';
import type { ActivityEvent } from '../contracts';
import { appendActivity, MAX_JOURNAL_EVENTS } from './activity-journal';
import type { Journal } from './activity-journal';
import { validActivityEvent } from '../contracts/activity-validation';
const now = Date.now();
const start: ActivityEvent = { schemaVersion: 1, eventId: 'e-1', attemptId: 'a-1', observedAt: now, kind: 'attempt_started', workload: 'unknown', explicitRegeneration: false };
const empty = (): Journal => ({ schemaVersion: 1, entries: [] });
describe('consented activity journal', () => {
  it('records once, regardless of replayed property ordering, and derives identity from caller context', () => {
    const journal = appendActivity(empty(), start, 5, true, now).journal;
    const reordered = Object.fromEntries(Object.entries(start).reverse()) as ActivityEvent;
    expect(appendActivity(journal, reordered, 5, true, now).receipt.disposition).toBe('duplicate');
    expect(journal.entries[0].tabId).toBe(5);
    expect(() => appendActivity(journal, start, 9, true, now)).toThrow('INVALID_MESSAGE');
  });
  it('ignores new activity while paused but allows an already-started attempt to be interrupted', () => {
    expect(appendActivity(empty(), start, 5, false, now).receipt.disposition).toBe('paused');
    const journal = appendActivity(empty(), start, 5, true, now).journal;
    const result = appendActivity(journal, { ...start, eventId: 'e-2', kind: 'attempt_interrupted' }, 5, false, now);
    expect(result.receipt.disposition).toBe('recorded');
    expect(result.journal.entries).toHaveLength(2);
  });
  it('quarantines missing-start or repeated terminal signals instead of settling attempts twice', () => {
    const terminal = { ...start, eventId: 'e-2', kind: 'attempt_completed' as const };
    expect(appendActivity(empty(), terminal, 5, true, now).receipt.disposition).toBe('quarantined');
    let journal = appendActivity(empty(), start, 5, true, now).journal;
    journal = appendActivity(journal, terminal, 5, true, now).journal;
    expect(appendActivity(journal, { ...terminal, eventId: 'e-3' }, 5, true, now).receipt.disposition).toBe('quarantined');
  });
  it('bounds storage, expires old metadata, and rejects stale/future events', () => {
    const full = { schemaVersion: 1 as const, entries: Array.from({ length: MAX_JOURNAL_EVENTS }, (_, index) => ({ event: { ...start, eventId: `old-${index}` }, tabId: 5, receivedAt: now, quarantined: true })) };
    expect(() => appendActivity(full, start, 5, true, now)).toThrow('JOURNAL_FULL');
    full.entries.forEach(entry => { entry.receivedAt = 0; });
    expect(appendActivity(full, start, 5, true, now).journal.entries).toHaveLength(1);
    expect(() => appendActivity(empty(), { ...start, observedAt: now + 400000 }, 5, true, now)).toThrow();
  });
  it('rejects extra content, arbitrary tab identity and malformed event metadata', () => {
    expect(validActivityEvent(start)).toBe(true);
    for (const value of [{ ...start, prompt: 'private' }, { ...start, tabId: 5 }, { ...start, visibleModelLabel: 'page string' }, { ...start, observedAt: NaN }, { ...start, explicitRegeneration: 'yes' }]) expect(validActivityEvent(value)).toBe(false);
  });
});
