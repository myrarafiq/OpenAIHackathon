import type { PlatformClient, SessionSummary, SproutSettings, StoredAttempt } from '../contracts';
import type { UISnapshot } from '../contracts/ui-runtime';
import { defaultSettings, foundationSummary } from './defaults';

export function createMockClient(overrides: {
  summary?: Partial<SessionSummary>;
  settings?: Partial<SproutSettings>;
  attempts?: StoredAttempt[];
} = {}): PlatformClient & { setDemoSnapshot(snapshot: UISnapshot): void } {
  let snapshot: UISnapshot = {
    summary: { ...foundationSummary(), ...overrides.summary, demo: true },
    settings: { ...defaultSettings(), ...overrides.settings },
    attempts: structuredClone(overrides.attempts),
  };
  const listeners = new Set<(snapshot: UISnapshot) => void>();
  const publish = () => listeners.forEach(listener => listener(structuredClone(snapshot)));
  return {
    getSummary: async () => structuredClone(snapshot.summary),
    getSettings: async () => structuredClone(snapshot.settings),
    getCapabilities: async () => ({ observationControl: true, subscriptions: true, activeTabSession: true, orderedAttempts: true }),
    getSnapshot: async () => structuredClone(snapshot),
    setObservation: async enabled => {
      if (enabled && !snapshot.settings.onboardingCompleted) throw new Error('Complete onboarding before enabling observation.');
      snapshot = { ...snapshot, settings: { ...snapshot.settings, enabled }, summary: {
        ...snapshot.summary, demo: true, observationStatus: enabled ? 'active' : 'paused', generationStatus: 'idle',
      } };
      publish();
      return structuredClone(snapshot);
    },
    subscribe: (_scope, onSnapshot) => {
      listeners.add(onSnapshot); onSnapshot(structuredClone(snapshot));
      return () => { listeners.delete(onSnapshot); };
    },
    setDemoSnapshot: next => {
      snapshot = structuredClone({ ...next, summary: { ...next.summary, demo: true } });
      publish();
    },
  };
}
