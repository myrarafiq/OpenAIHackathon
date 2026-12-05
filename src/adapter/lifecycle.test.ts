import { beforeEach, describe, expect, it } from 'vitest';
import type { ActivityEvent } from '../contracts';
import { ActivityLifecycle, ATTEMPT_TIMEOUT_MS, INTENT_TIMEOUT_MS } from './lifecycle';
import type { AdapterState, CoverageGap, PageSignals, TurnSignal } from './types';

const turn = (key: string, role: TurnSignal['role'], extra: Partial<TurnSignal> = {}): TurnSignal =>
  ({ key, role, workload: 'text', streaming: false, finished: false, failed: false, ...extra });
const user = turn('new-user', 'user');
const assistant = turn('new-assistant', 'assistant', { streaming: true });
const finished = { ...assistant, streaming: false, finished: true };

describe('activity lifecycle', () => {
  let clock: number;
  let events: ActivityEvent[];
  let gaps: CoverageGap[];
  let states: AdapterState[];
  let machine: ActivityLifecycle;
  let page: PageSignals;
  beforeEach(() => {
    clock = 100;
    let sequence = 0;
    events = []; gaps = []; states = [];
    page = { routeKey: '/c/current-private-route', available: true, generating: false, turns: [], composerWorkload: 'text' };
    machine = new ActivityLifecycle({ onEvent: e => events.push(e), onCoverageGap: r => gaps.push(r),
      onState: s => states.push(s) }, () => clock, () => `local-${++sequence}`);
  });

  function enable() { machine.setEnabled(true, page); }
  function send() { machine.submission(page); }
  function stream() {
    page = { ...page, turns: [user, assistant], generating: true };
    machine.observe(page);
  }
  function complete() {
    page = { ...page, turns: [user, finished], generating: false };
    machine.observe(page);
  }

  it('baselines historical completed turns and never replays them', () => {
    page.turns = [user, finished]; enable();
    machine.observe(page); machine.observe({ ...page, turns: [...page.turns] });
    expect(events).toEqual([]);
    expect(machine.getState()).toEqual({ status: 'ready' });
  });

  it('requires intent AND a new user turn, then emits one completion', () => {
    enable(); send(); send(); // click + submit + Enter may signal the same intent
    expect(events).toEqual([]);
    stream(); machine.observe(page);
    complete(); machine.observe(page); machine.observe(page);
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_completed']);
    expect(events[0].attemptId).toBe(events[1].attemptId);
    expect(events[0].eventId).not.toBe(events[1].eventId);
    expect(events[1].workload).toBe('text');
    expect(gaps).toEqual([]);
    expect(machine.getState()).toEqual({ status: 'ready' });
  });

  it('does not adopt activity without submission evidence', () => {
    enable(); stream(); complete(); send(); machine.observe(page);
    expect(events).toEqual([]);
    expect(gaps).toContain('uninitiated-generation');
  });

  it('does not adopt a response already generating at baseline', () => {
    page = { ...page, turns: [user, assistant], generating: true }; enable();
    complete(); expect(events).toEqual([]);
    expect(gaps).toEqual(['uninitiated-generation']);
  });

  it('expires an unconfirmed/blocked submission intent', () => {
    enable(); send(); clock += INTENT_TIMEOUT_MS;
    stream(); complete();
    expect(events).toEqual([]);
  });

  it('never treats inactivity or disappearance of stop alone as completion', () => {
    enable(); send(); stream();
    page = { ...page, generating: false, turns: [user, { ...assistant, streaming: false }] };
    machine.observe(page);
    expect(events.map(e => e.kind)).toEqual(['attempt_started']);
    clock += ATTEMPT_TIMEOUT_MS; machine.observe(page);
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_interrupted']);
    expect(machine.getState()).toEqual({ status: 'unavailable', reason: 'timeout' });
  });

  it('records a too-fast completion as unknown instead of claiming validated text', () => {
    enable(); send(); complete();
    expect(events[1]).toMatchObject({ kind: 'attempt_completed', workload: 'unknown' });
    expect(gaps).toContain('unconfirmed-completion');
  });

  it('marks an explicit stop interrupted even when copy controls later appear', () => {
    enable(); send(); stream(); machine.stop(); complete(); machine.stop();
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_interrupted']);
  });

  it('interrupts on pause and rebaselines on resume without backfill', () => {
    enable(); send(); stream(); machine.setEnabled(false, page);
    complete(); send();
    machine.setEnabled(true, page); machine.observe(page);
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_interrupted']);
    expect(machine.getState()).toEqual({ status: 'ready' });
  });

  it('interrupts on conversation navigation and baselines the opened history', () => {
    enable(); send(); stream();
    page = { ...page, routeKey: '/c/other', generating: false,
      turns: [turn('old-user', 'user'), turn('old-answer', 'assistant', { finished: true })] };
    machine.observe(page); machine.observe(page);
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_interrupted']);
    expect(gaps).toContain('navigation');
  });

  it('preserves an evidenced new-chat attempt when its URL becomes /c/id', () => {
    page.routeKey = '/'; enable(); send(); stream();
    page.routeKey = '/c/assigned'; machine.observe(page); complete();
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_completed']);
  });

  it('handles URL assignment and first user turn in the same observation', () => {
    page.routeKey = '/'; enable(); send(); page.routeKey = '/c/assigned'; stream(); complete();
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_completed']);
  });

  it('fails closed on lost essential DOM and requires an explicit retry', () => {
    enable(); send(); stream(); machine.observe({ ...page, available: false });
    complete(); send(); stream(); complete();
    expect(events.map(e => e.kind)).toEqual(['attempt_started', 'attempt_interrupted']);
    expect(machine.getState()).toMatchObject({ status: 'unavailable' });
    machine.retry(page); machine.observe(page);
    expect(machine.getState()).toEqual({ status: 'ready' });
    expect(events).toHaveLength(2);
  });

  it('treats a visible error as interruption rather than completion', () => {
    enable(); send(); stream();
    machine.observe({ ...page, generating: false, turns: [user, { ...finished, failed: true }] });
    expect(events[1].kind).toBe('attempt_interrupted');
    expect(machine.getState()).toEqual({ status: 'unavailable', reason: 'response-error' });
  });

  it.each(['unsupported', 'unknown'] as const)('keeps %s activity out of ordinary text classification', workload => {
    page.composerWorkload = workload; enable(); send(); stream(); complete();
    expect(events[1].workload).toBe(workload);
    expect(gaps).toContain(`${workload}-workload`);
  });

  it('keeps attachment classification after the draft attachment chip disappears', () => {
    page.composerWorkload = 'unsupported'; enable(); send(); page.composerWorkload = 'text';
    stream(); complete(); expect(events[1].workload).toBe('unsupported');
  });

  it('downgrades when unsupported tool/media content appears during streaming', () => {
    enable(); send(); stream();
    machine.observe({ ...page, turns: [user, { ...assistant, workload: 'unsupported' }] });
    complete(); expect(events[1].workload).toBe('unsupported');
  });

  it('confirms regeneration separately and cannot reuse the prior completion', () => {
    enable(); send(); stream(); complete();
    const firstId = events[0].attemptId;
    machine.submission(page, true); machine.observe(page);
    expect(events).toHaveLength(2);
    stream(); machine.observe(page); complete(); machine.observe(page);
    expect(events.map(e => e.kind)).toEqual([
      'attempt_started', 'attempt_completed', 'attempt_started', 'attempt_completed',
    ]);
    expect(events[2].explicitRegeneration).toBe(true);
    expect(events[2].attemptId).not.toBe(firstId);
    expect(events[3].attemptId).toBe(events[2].attemptId);
  });

  it('does not count a regeneration click that never starts', () => {
    page.turns = [user, finished]; enable(); machine.submission(page, true);
    machine.observe(page); clock += INTENT_TIMEOUT_MS; machine.observe(page);
    expect(events).toEqual([]);
  });

  it('exposes metadata-only events without route, DOM IDs or page content', () => {
    enable(); send(); stream(); complete();
    for (const event of events) expect(Object.keys(event).sort()).toEqual([
      'attemptId', 'eventId', 'explicitRegeneration', 'kind', 'observedAt', 'schemaVersion', 'workload',
    ]);
    expect(JSON.stringify(events)).not.toMatch(/current-private-route|new-user|new-assistant/);
  });
});
