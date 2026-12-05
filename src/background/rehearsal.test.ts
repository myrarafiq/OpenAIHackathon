import { describe, expect, it } from 'vitest';
import { emptyRehearsal, reduceRehearsal, rehearsalSummary } from './rehearsal';
import { isRehearsalRequest } from '../contracts/rehearsal';

describe('isolated background rehearsal', () => {
  it('counts a synthetic completion exactly once even after repeated replay', () => {
    let state = reduceRehearsal(emptyRehearsal(), 'start');
    expect(rehearsalSummary(state).session.estimatedWh).toBe(0);
    expect(rehearsalSummary(state).generationStatus).toBe('generating');
    state = reduceRehearsal(state, 'complete');
    for (let i = 0; i < 5; i++) state = reduceRehearsal(state, 'replay');
    expect(rehearsalSummary(state)).toMatchObject({ demo: true, session: { estimatedWh: .3, eligibleCompletedAttempts: 1 } });
    state = reduceRehearsal(reduceRehearsal(state, 'start'), 'complete');
    expect(rehearsalSummary(state).session.estimatedWh).toBe(.6);
    expect(rehearsalSummary(reduceRehearsal(state, 'reset')).session.estimatedWh).toBe(0);
  });
  it('ignores completion without a start and repeated starts', () => {
    expect(reduceRehearsal(emptyRehearsal(), 'complete')).toEqual(emptyRehearsal());
    const state = reduceRehearsal(emptyRehearsal(), 'start');
    expect(reduceRehearsal(state, 'start')).toBe(state);
  });
  it('rejects arbitrary activity content and unknown actions', () => {
    expect(isRehearsalRequest({ type: 'REHEARSAL', action: 'start', requestId: 'demo-1' })).toBe(true);
    expect(isRehearsalRequest({ type: 'REHEARSAL', action: 'start', requestId: 'demo-1', prompt: 'private' })).toBe(false);
    expect(isRehearsalRequest({ type: 'REHEARSAL', action: 'enable', requestId: 'demo-1' })).toBe(false);
  });
});
