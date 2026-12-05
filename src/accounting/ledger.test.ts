import { describe, expect, it } from 'vitest';
import type { ActivityEvent, Workload } from '../contracts';
import { accountEvent, accountingView, emptyLedger, interruptTab, localDateKey, PROFILE,
  pruneLedger, RETENTION_MS, SESSION_IDLE_MS, type Ledger } from './ledger';

const time = new Date(2026, 11, 5, 12).getTime();
const event = (id: string, kind: ActivityEvent['kind'], at = time, workload: Workload = 'text', regen = false): ActivityEvent =>
  ({ schemaVersion: 1, eventId: `${id}-${kind}`, attemptId: id, observedAt: at, kind, workload, explicitRegeneration: regen });
function apply(ledger: Ledger, value: ActivityEvent, tab = 'tab-a', enabled = true) {
  return accountEvent(ledger, value, { tabSessionId: tab, enabled, now: value.observedAt });
}
function complete(ledger = emptyLedger(), id = 'a', tab = 'tab-a', at = time, workload: Workload = 'text', regen = false) {
  ledger = apply(ledger, event(id, 'attempt_started', at, workload, regen), tab).ledger;
  return apply(ledger, event(id, 'attempt_completed', at + 1000, workload, regen), tab).ledger;
}
const view = (ledger: Ledger, tab = 'tab-a') => accountingView(ledger, tab, localDateKey(time));

describe('production accounting engine', () => {
  it('counts an eligible completion once and freezes its profile and estimate', () => {
    const ledger = complete();
    expect(view(ledger).session).toMatchObject({ estimatedWh: .3, eligibleCompletedAttempts: 1, coverage: 'complete' });
    expect(ledger.records[0].attempt).toMatchObject({ profileId: PROFILE.id, profileVersion: PROFILE.version, estimatedWh: .3 });
    expect(apply(ledger, event('a', 'attempt_completed', time + 1000))).toEqual({ ledger, disposition: 'duplicate' });
    expect(apply(ledger, { ...event('a', 'attempt_completed', time + 2000), eventId: 'another-completion' }).disposition).toBe('quarantined');
  });
  it('preserves input state and survives a JSON persistence round trip', () => {
    const initial = emptyLedger();
    const ledger: Ledger = JSON.parse(JSON.stringify(complete(initial)));
    expect(initial.records).toEqual([]);
    expect(apply(ledger, event('a', 'attempt_completed', time + 1000)).disposition).toBe('duplicate');
    const snapshot = view(ledger);
    snapshot.attempts[0].estimatedWh = 999;
    expect(view(ledger).session.estimatedWh).toBe(.3);
  });
  it('rejects event ID collisions across tabs and conflicting payloads', () => {
    const ledger = complete();
    expect(() => apply(ledger, event('a', 'attempt_completed', time + 1000), 'tab-b')).toThrow('EVENT_CONFLICT');
    expect(() => apply(ledger, event('a', 'attempt_completed', time + 1000, 'unsupported'))).toThrow('EVENT_CONFLICT');
  });
  it('quarantines terminals without starts, reverse timestamps and conflicting regeneration flags', () => {
    expect(apply(emptyLedger(), event('a', 'attempt_completed')).disposition).toBe('quarantined');
    const ledger = apply(emptyLedger(), event('a', 'attempt_started')).ledger;
    expect(apply(ledger, event('a', 'attempt_completed', time - 1)).disposition).toBe('quarantined');
    expect(apply(ledger, event('a', 'attempt_completed', time + 1, 'text', true)).disposition).toBe('quarantined');
    expect(view(ledger).generationStatus).toBe('generating');
  });
  it('uses consent for starts and completions, allowing interruption after pause', () => {
    expect(apply(emptyLedger(), event('a', 'attempt_started'), 'tab-a', false).disposition).toBe('paused');
    let ledger = apply(emptyLedger(), event('a', 'attempt_started')).ledger;
    expect(apply(ledger, event('a', 'attempt_completed', time + 1), 'tab-a', false).disposition).toBe('paused');
    ledger = apply(ledger, event('a', 'attempt_interrupted', time + 1), 'tab-a', false).ledger;
    expect(view(ledger).session).toMatchObject({ estimatedWh: null, interruptedAttempts: 1, coverage: 'none' });
    expect(apply(ledger, event('a', 'attempt_completed', time + 2)).disposition).toBe('quarantined');
  });
  it.each(['unknown', 'unsupported'] as const)('keeps %s-only totals unavailable', workload => {
    const ledger = complete(emptyLedger(), 'a', 'tab-a', time, workload);
    expect(view(ledger).session).toMatchObject({ estimatedWh: null, eligibleCompletedAttempts: 0, coverage: 'none' });
    expect(ledger.records[0].attempt.estimatedWh).toBeUndefined();
  });
  it('does not upgrade an unknown start when a terminal claims text', () => {
    const ledger = apply(emptyLedger(), event('a', 'attempt_started', time, 'unknown')).ledger;
    expect(view(apply(ledger, event('a', 'attempt_completed', time + 1)).ledger).session.estimatedWh).toBeNull();
  });
  it('retains eligible energy alongside visible incomplete coverage', () => {
    let ledger = complete();
    ledger = complete(ledger, 'b', 'tab-a', time + 2000, 'unsupported');
    expect(view(ledger).session).toMatchObject({ estimatedWh: .3, eligibleCompletedAttempts: 1, unsupportedAttempts: 1, coverage: 'partial' });
  });
  it('isolates tab sessions but reconciles their daily totals and explicit regenerations', () => {
    let ledger = complete();
    ledger = complete(ledger, 'b', 'tab-b', time + 2000, 'text', true);
    expect(view(ledger).session.estimatedWh).toBe(.3);
    expect(view(ledger, 'tab-b').attempts[0].explicitRegeneration).toBe(true);
    expect(view(ledger).today.estimatedWh).toBe(.6);
    expect(view(ledger).today.eligibleCompletedAttempts).toBe(2);
  });
  it('starts a new session at exactly thirty idle minutes since the last event', () => {
    let ledger = complete();
    ledger = complete(ledger, 'b', 'tab-a', time + 1000 + SESSION_IDLE_MS);
    expect(view(ledger).attempts.map(attempt => attempt.attemptId)).toEqual(['b']);
    expect(view(ledger).today.eligibleCompletedAttempts).toBe(2);
  });
  it('continues a session below the idle boundary and orders the attempt trail', () => {
    const ledger = complete(complete(), 'b', 'tab-a', time + SESSION_IDLE_MS);
    expect(view(ledger).attempts.map(attempt => attempt.attemptId)).toEqual(['a', 'b']);
    expect(view(ledger).session.eligibleCompletedAttempts).toBe(2);
  });
  it('assigns daily totals to the completion date and freezes date keys on reads', () => {
    let ledger = apply(emptyLedger(), event('a', 'attempt_started')).ledger;
    ledger = accountEvent(ledger, event('a', 'attempt_completed', time + 1),
      { tabSessionId: 'tab-a', enabled: true, now: time + 1 }, () => '2026-12-06').ledger;
    expect(view(ledger).today.estimatedWh).toBe(0);
    expect(accountingView(ledger, 'tab-a', '2026-12-06').today.estimatedWh).toBe(.3);
    expect(localDateKey(new Date(2026, 0, 2, 23, 59).getTime())).toBe('2026-01-02');
  });
  it('settles lost-tab active attempts without fabricating energy or changing completed records', () => {
    let ledger = complete();
    ledger = apply(ledger, event('b', 'attempt_started', time + 2000)).ledger;
    const recovered = interruptTab(ledger, 'tab-a', time + 3000);
    expect(view(recovered).session).toMatchObject({ estimatedWh: .3, interruptedAttempts: 1, coverage: 'partial' });
    expect(view(recovered).generationStatus).toBe('idle');
    expect(recovered.records[0]).toBe(ledger.records[0]);
    expect(interruptTab(recovered, 'tab-a', time + 4000)).toEqual(recovered);
    expect(apply(recovered, event('b', 'attempt_completed', time + 4000)).disposition).toBe('quarantined');
  });
  it('prunes at the thirty-day boundary, including stale active records', () => {
    const ledger = complete();
    expect(pruneLedger(ledger, time + 1000 + RETENTION_MS).records).toHaveLength(1);
    expect(pruneLedger(ledger, time + 1001 + RETENTION_MS).records).toHaveLength(0);
  });
  it('rejects stale/future events, page-derived strings and invalid field types', () => {
    const context = { tabSessionId: 'tab-a', enabled: true, now: time };
    for (const value of [{ ...event('a', 'attempt_started'), prompt: 'private' },
      { ...event('a', 'attempt_started'), visibleModelLabel: 'untrusted' },
      { ...event('a', 'attempt_started'), observedAt: time - RETENTION_MS - 1 },
      { ...event('a', 'attempt_started'), observedAt: time + 300001 },
      { ...event('a', 'attempt_started'), workload: 'image' }]) {
      expect(() => accountEvent(emptyLedger(), value as ActivityEvent, context)).toThrow('INVALID_EVENT');
    }
  });
  it('bounds stored attempts and refuses overflow without mutating the ledger', () => {
    const record = complete().records[0];
    const ledger: Ledger = { schemaVersion: 1, records: Array.from({ length: 2000 }, (_, index) =>
      ({ ...record, attempt: { ...record.attempt, attemptId: `old-${index}` } })) };
    expect(() => apply(ledger, event('new', 'attempt_started', time + 2000))).toThrow('LEDGER_FULL');
    expect(ledger.records).toHaveLength(2000);
  });
});
