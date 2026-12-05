import { appendActivity, JOURNAL_KEY, validJournal, ACTIVITY_CUTOFF_KEY } from './activity-journal';
import type { Journal } from './activity-journal';
import type { RuntimeRequest, RuntimeSnapshot, SproutSettings } from '../contracts';
import { PET_KEY, parsePet } from '../contracts/preferences';
import { isRuntimeRequest, validSettingsPatch } from '../contracts/runtime-validation';
import { defaultSettings, foundationSummary } from '../platform/defaults';

export const SETTINGS_KEY = 'sprout.settings.v1';
// Reserved production keys for A3/A4. Never clear arbitrary extension storage.
export const ACTIVITY_KEYS = ['sprout.records.v1', 'sprout.tips.v1', JOURNAL_KEY];
type Storage = { get(keys: string[]): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<unknown>; remove(keys: string[]): Promise<unknown> };

export class RuntimeService {
  private queue: Promise<unknown> = Promise.resolve();
  private revision = 0;
  private listeners = new Set<(snapshot: RuntimeSnapshot) => void>();
  constructor(private storage: Storage) {}
  private serial<T>(work: () => Promise<T>): Promise<T> {
    const result = this.queue.then(work);
    this.queue = result.catch(() => {});
    return result;
  }
  private async read(): Promise<RuntimeSnapshot> {
    const stored = await this.storage.get([SETTINGS_KEY, PET_KEY]);
    const raw = stored[SETTINGS_KEY];
    const settings: SproutSettings = { ...defaultSettings(), ...(validSettingsPatch(raw) ? raw : this.recoverSettings(raw)) };
    settings.enabled &&= settings.onboardingCompleted;
    const summary = foundationSummary();
    summary.observationStatus = settings.enabled ? 'unavailable' : 'paused';
    // No production accounting exists yet. A settings preference is not proof
    // of active observation or a known zero. Keep unavailable coverage explicit.
    summary.session.estimatedWh = summary.today.estimatedWh = null;
    summary.session.coverage = summary.today.coverage = 'none';
    return { revision: this.revision, settings, petPreferences: parsePet(stored[PET_KEY]), summary };
  }
  private recoverSettings(raw: unknown) {
    const patch: Record<string, unknown> = {};
    if (raw && typeof raw === 'object') for (const key of ['enabled','tipsEnabled','theme','onboardingCompleted']) {
      const value = (raw as Record<string,unknown>)[key];
      if (validSettingsPatch({ [key]: value })) patch[key] = value;
    }
    return patch as Partial<SproutSettings>;
  }
  snapshot() { return this.serial(() => this.read()); }
  listen(listener: (snapshot: RuntimeSnapshot) => void) {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }
  private async broadcast() {
    this.revision++;
    const snapshot = await this.read();
    for (const listener of this.listeners) { try { listener(structuredClone(snapshot)); } catch { this.listeners.delete(listener); } }
  }
  execute(request: RuntimeRequest, context?: { tabId: number }): Promise<unknown> {
    return this.serial(async () => {
      if (!isRuntimeRequest(request)) throw new Error('INVALID_MESSAGE');
      const current = await this.read();
      switch (request.type) {
        case 'ACTIVITY_EVENT': {
          if (!context || !Number.isSafeInteger(context.tabId) || context.tabId < 0) throw new Error('INVALID_MESSAGE');
          const stored = await this.storage.get([JOURNAL_KEY, ACTIVITY_CUTOFF_KEY]);
          const cutoff = stored[ACTIVITY_CUTOFF_KEY];
          if (typeof cutoff === 'number' && request.event.observedAt <= cutoff) return { disposition: 'paused' };
          const journal = stored[JOURNAL_KEY] as Journal | undefined;
          if (stored[JOURNAL_KEY] !== undefined && !validJournal(stored[JOURNAL_KEY])) throw new Error('STORAGE_UNAVAILABLE');
          const result = appendActivity(journal ?? { schemaVersion: 1, entries: [] }, request.event, context.tabId,
            current.settings.enabled && current.settings.onboardingCompleted);
          if (result.changed) await this.storage.set({ [JOURNAL_KEY]: result.journal });
          return result.receipt;
        }
        case 'GET_SETTINGS': return current.settings;
        case 'GET_RUNTIME_SNAPSHOT': return current;
        case 'GET_CAPABILITIES': return {observationControl:true,subscriptions:true,activeTabSession:false,orderedAttempts:false};
        case 'GET_SUMMARY': return current.summary;
        case 'GET_PET_PREFERENCES': return current.petPreferences;
        case 'UPDATE_SETTINGS': {
          const next = { ...current.settings, ...request.patch };
          if (next.enabled && !next.onboardingCompleted) throw new Error('INVALID_MESSAGE');
          await this.storage.set({ [SETTINGS_KEY]: next });
          await this.broadcast(); return next;
        }
        case 'UPDATE_PET_PREFERENCES': {
          const next = parsePet({ ...current.petPreferences, ...request.patch,
            position: { ...current.petPreferences.position, ...request.patch.position } });
          await this.storage.set({ [PET_KEY]: next });
          await this.broadcast(); return next;
        }
        case 'CLEAR_LOCAL_DATA':
          await this.storage.set({ [ACTIVITY_CUTOFF_KEY]: Date.now() });
          await this.storage.remove(ACTIVITY_KEYS); await this.broadcast(); return null;
        case 'RESET_EXTENSION':
          await this.storage.set({ [ACTIVITY_CUTOFF_KEY]: Date.now() });
          await this.storage.remove([...ACTIVITY_KEYS, PET_KEY, SETTINGS_KEY]); await this.broadcast(); return null;
      }
    });
  }
}
