import type { ActivityEvent, SessionSummary } from '../contracts';
import type { RehearsalAction, RehearsalState } from '../contracts/rehearsal';
import { emptyEnergy } from '../platform/defaults';

export const emptyRehearsal = (): RehearsalState => ({ events: [], attemptId: null });

// Same metadata lifecycle as the adapter, with a bounded, separate demo ledger.
export function reduceRehearsal(state: RehearsalState, action: RehearsalAction): RehearsalState {
  if (action === 'reset') return emptyRehearsal();
  if (action === 'start') {
    if (state.attemptId || state.events.length >= 200) return state;
    const id = crypto.randomUUID();
    const event: ActivityEvent = { schemaVersion: 1, eventId: `${id}-start`, attemptId: id,
      observedAt: Date.now(), kind: 'attempt_started', workload: 'text', explicitRegeneration: false };
    return { attemptId: id, events: [...state.events, event] };
  }
  if (action === 'replay') {
    const completion = [...state.events].reverse().find(event => event.kind === 'attempt_completed');
    return completion ? applyEvent(state, completion) : state;
  }
  if (!state.attemptId) return state;
  return applyEvent(state, { schemaVersion: 1, eventId: `${state.attemptId}-complete`,
    attemptId: state.attemptId, observedAt: Date.now(), kind: 'attempt_completed',
    workload: 'text', explicitRegeneration: false });
}

function applyEvent(state: RehearsalState, event: ActivityEvent): RehearsalState {
  if (state.events.some(previous => previous.eventId === event.eventId
    || (previous.attemptId === event.attemptId && previous.kind === 'attempt_completed'))) return state;
  if (!state.events.some(previous => previous.attemptId === event.attemptId && previous.kind === 'attempt_started')) return state;
  return { events: [...state.events, event], attemptId: null };
}

export function rehearsalSummary(state: RehearsalState): SessionSummary {
  const completed = state.events.filter(event => event.kind === 'attempt_completed').length;
  const energy = { ...emptyEnergy(), eligibleCompletedAttempts: completed, estimatedWh: completed * .3 };
  return { sessionId: 'demo-rehearsal', observationStatus: 'active',
    generationStatus: state.attemptId ? 'generating' : 'idle', session: energy, today: { ...energy },
    activeProfileId: 'demo-gpt4o-proxy', activeProfileVersion: '1', demo: true };
}
