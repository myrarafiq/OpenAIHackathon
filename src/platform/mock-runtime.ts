import type { RuntimeClient, RuntimeSnapshot, SessionSummary, SproutSettings, StoredAttempt } from '../contracts';
import type { UISnapshot } from '../contracts/ui-runtime';
import { parsePet } from '../contracts/preferences';
import { validPetPatch, validSettingsPatch } from '../contracts/runtime-validation';
import { defaultSettings, foundationSummary, emptyEnergy } from './defaults';
/** Per-client memory only, including preferences. Demo never touches Chrome storage. */
export function createMockClient(overrides: { summary?: Partial<SessionSummary>; settings?: Partial<SproutSettings>; attempts?:StoredAttempt[] } = {}): RuntimeClient & {setDemoSnapshot(snapshot:UISnapshot):void} {
  let summary: SessionSummary = { ...foundationSummary(), ...overrides.summary, demo: true };
  let settings = { ...defaultSettings(), ...overrides.settings };
  let petPreferences = parsePet(null);
  let revision = 0;
  let attempts=overrides.attempts;
  const listeners = new Set<(s: RuntimeSnapshot) => void>();
  const snapshot = (): RuntimeSnapshot => structuredClone({ revision, settings, petPreferences, summary, attempts });
  function publish() { revision++; for (const listener of listeners) listener(snapshot()); }
  const client:RuntimeClient & {setDemoSnapshot(snapshot:UISnapshot):void} = {
    getCapabilities:async()=>({observationControl:true,subscriptions:true,activeTabSession:true,orderedAttempts:true}),
    getSnapshot:async()=>snapshot(),
    async setObservation(enabled){await client.updateSettings({enabled});return snapshot();},
    subscribeUI:(_scope,next,lost)=>client.subscribe(s=>next(s),lost),
    setDemoSnapshot(next){summary={...structuredClone(next.summary),demo:true};settings=structuredClone(next.settings);attempts=structuredClone(next.attempts);publish();},
    getSummary: async () => structuredClone(summary), getSettings: async () => structuredClone(settings),
    getPetPreferences: async () => structuredClone(petPreferences),
    async updateSettings(patch) {
      if (!validSettingsPatch(patch)) throw new Error('Invalid settings.');
      const next = { ...settings, ...patch };
      if (next.enabled && !next.onboardingCompleted) throw new Error('Complete onboarding before enabling.');
      settings = next; summary = { ...summary, observationStatus: settings.enabled ? 'active' : 'paused' };
      publish(); return structuredClone(settings);
    },
    async updatePetPreferences(patch) {
      if (!validPetPatch(patch)) throw new Error('Invalid pet preferences.');
      petPreferences = parsePet({ ...petPreferences, ...patch, position: { ...petPreferences.position, ...patch.position } });
      publish(); return structuredClone(petPreferences);
    },
    subscribe(listener) {
      listeners.add(listener); queueMicrotask(() => { if (listeners.has(listener)) listener(snapshot()); });
      return () => { listeners.delete(listener); };
    },
    async clearLocalData() { summary = { ...summary, sessionId: null, session: emptyEnergy(), today: emptyEnergy() }; publish(); },
    async resetExtension() { settings = defaultSettings(); petPreferences = parsePet(null); summary = { ...foundationSummary(), demo: true }; publish(); },
  };
  return client;
}
