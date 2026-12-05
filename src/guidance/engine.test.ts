import { describe, expect, it } from 'vitest';
import { chooseTip, emptyGuidance, transition } from './engine';
import type { Evidence } from './engine';
import { parseGuidance, validAction } from './storage';
const evidence: Evidence = { sessionId: 'session-1', completed: 3, regenerations: 0, afterCompletion: true, typing: false, streaming: false };
describe('deterministic guidance', () => {
  it('uses only the documented thresholds, with regeneration first', () => {
    expect(chooseTip({ ...evidence, completed: 2 })).toBeNull();
    expect(chooseTip(evidence)).toBe('detail');
    expect(chooseTip({ ...evidence, regenerations: 2 })).toBe('clarify');
  });
  it.each([{ typing: true }, { streaming: true }, { afterCompletion: false }])('suppresses guidance with %j', gate => {
    expect(chooseTip({ ...evidence, ...gate })).toBeNull();
  });
  it('claims once per session, remembers dismissal, and preserves it after a reload', () => {
    const first = transition(emptyGuidance(), { kind: 'claim', evidence });
    expect(first.claimed).toBe('detail');
    expect(transition(first.state, { kind: 'claim', evidence: { ...evidence, regenerations: 2 } }).claimed).toBeNull();
    const dismissed = transition(first.state, { kind: 'dismiss', sessionId: evidence.sessionId });
    const reloaded = parseGuidance(JSON.parse(JSON.stringify(dismissed.state)));
    expect(reloaded.sessions['session-1'].dismissed).toBe(true);
    expect(transition(reloaded, { kind: 'claim', evidence }).claimed).toBeNull();
  });
  it('keeps global disablement across sessions and allows explicit re-enable', () => {
    const disabled = transition(emptyGuidance(), { kind: 'enabled', enabled: false }).state;
    expect(transition(disabled, { kind: 'claim', evidence }).claimed).toBeNull();
    const enabled = transition(disabled, { kind: 'enabled', enabled: true }).state;
    expect(transition(enabled, { kind: 'claim', evidence: { ...evidence, sessionId: 'another' } }).claimed).toBe('detail');
  });
  it('bounds history and prunes expired records', () => {
    const state = emptyGuidance();
    for (let i = 0; i < 205; i++) state.sessions[`session-${i}`] = { tip: 'detail', dismissed: false, at: Date.now() - i };
    expect(Object.keys(transition(state, { kind: 'read' }).state.sessions)).toHaveLength(200);
    state.sessions.expired = { tip: 'detail', dismissed: true, at: 0 };
    expect(transition(state, { kind: 'read' }).state.sessions).not.toHaveProperty('expired');
  });
  it('validates metadata-only actions and fails safely on corrupt preferences', () => {
    expect(validAction({ kind: 'claim', evidence })).toBe(true);
    expect(validAction({ kind: 'claim', evidence: { ...evidence, prompt: 'not allowed' } })).toBe(false);
    expect(validAction({ kind: 'enabled', enabled: 'false' })).toBe(false);
    expect(validAction({ kind: 'claim', evidence: { ...evidence, completed: NaN } })).toBe(false);
    expect(parseGuidance('broken').enabled).toBe(false);
  });
});
