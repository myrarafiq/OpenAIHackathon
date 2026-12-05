import type { PetPatch, PetPreferences } from './preferences';
import type { UICapabilities, UIScope, UISnapshot } from './ui-runtime';
export type { PetPatch, PetPreferences } from './preferences';
export type Workload = 'text' | 'unsupported' | 'unknown';

export type ActivityEvent = {
  schemaVersion: 1;
  eventId: string;
  attemptId: string;
  observedAt: number;
  kind: 'attempt_started' | 'attempt_completed' | 'attempt_interrupted';
  workload: Workload;
  explicitRegeneration: boolean;
  visibleModelLabel?: string;
};

export type EstimateProfile = {
  id: string;
  version: string;
  label: string;
  method: 'per_completed_exchange';
  whPerExchange: number;
  benchmarkModel: string;
  sourceUrl: string;
  sourcePublicationYear: number;
  systemBoundary: string;
  limitations: string[];
  reviewedAt: string;
};

export type StoredAttempt = {
  attemptId: string;
  sessionId: string;
  tabSessionId: string;
  startedAt: number;
  completedAt?: number;
  localDateKey?: string;
  status: 'active' | 'completed' | 'interrupted';
  workload: Workload;
  explicitRegeneration: boolean;
  estimatedWh?: number;
  profileId?: string;
  profileVersion?: string;
};

export type EnergySummary = {
  estimatedWh: number | null;
  eligibleCompletedAttempts: number;
  interruptedAttempts: number;
  unsupportedAttempts: number;
  unknownAttempts: number;
  coverage: 'complete' | 'partial' | 'none';
};

export type SessionSummary = {
  sessionId: string | null;
  observationStatus: 'active' | 'paused' | 'unavailable' | 'unsupported';
  generationStatus: 'idle' | 'generating';
  session: EnergySummary;
  today: EnergySummary;
  activeProfileId: string;
  activeProfileVersion: string;
  demo: boolean;
};

export type SproutSettings = {
  enabled: boolean;
  tipsEnabled: boolean;
  theme: 'system' | 'light' | 'dark';
  onboardingCompleted: boolean;
  retentionDays: 30;
};

export type SproutError = {
  code: 'STORAGE_UNAVAILABLE' | 'ADAPTER_UNAVAILABLE' | 'INVALID_MESSAGE'
    | 'UNSUPPORTED_SCHEMA' | 'UNKNOWN_ERROR';
  message: string;
  retryable: boolean;
};

// First increment: read-only transport. Add activity/settings mutations after
// lifecycle validation and consent are implemented; never silently accept them.
export type RequestData = {
  GET_SUMMARY: SessionSummary;
  GET_SETTINGS: SproutSettings;
};
export type RequestKind = keyof RequestData;
export type SproutRequest = {
  schemaVersion: 1;
  requestId: string;
  type: RequestKind;
};
export type SproutResponse<T> = {
  schemaVersion: 1;
  requestId: string;
} & ({ ok: true; data: T } | { ok: false; error: SproutError });

export interface PlatformClient {
  getSummary(): Promise<SessionSummary>;
  getSettings(): Promise<SproutSettings>;
  // Optional additions preserve existing read-only fixture clients.
  updateSettings?(patch: SettingsPatch): Promise<SproutSettings>;
  getPetPreferences?(): Promise<PetPreferences>;
  updatePetPreferences?(patch: PetPatch): Promise<PetPreferences>;
  subscribe?(onSnapshot: (snapshot: RuntimeSnapshot) => void, onError: (error: SproutError) => void): () => void;
  clearLocalData?(): Promise<void>;
  resetExtension?(): Promise<void>;
  getCapabilities?(): Promise<UICapabilities>;
  getSnapshot?(scope: UIScope): Promise<UISnapshot>;
  setObservation?(enabled: boolean, scope: UIScope): Promise<UISnapshot>;
  subscribeUI?(scope: UIScope, onSnapshot: (snapshot: UISnapshot) => void, onDisconnect: () => void): () => void;
}

export type SettingsPatch = Partial<Pick<SproutSettings, 'enabled' | 'tipsEnabled' | 'theme' | 'onboardingCompleted'>>;
export type RuntimeSnapshot = { revision: number; settings: SproutSettings; petPreferences: PetPreferences; summary: SessionSummary; attempts?: StoredAttempt[] };
export type RuntimeRequest = SproutRequest
  | { schemaVersion: 1; requestId: string; type: 'ACTIVITY_EVENT'; event: ActivityEvent }
  | { schemaVersion: 1; requestId: string; type: 'UPDATE_SETTINGS'; patch: SettingsPatch }
  | { schemaVersion: 1; requestId: string; type: 'GET_PET_PREFERENCES' | 'GET_RUNTIME_SNAPSHOT' | 'GET_CAPABILITIES' }
  | { schemaVersion: 1; requestId: string; type: 'UPDATE_PET_PREFERENCES'; patch: PetPatch }
  | { schemaVersion: 1; requestId: string; type: 'CLEAR_LOCAL_DATA' | 'RESET_EXTENSION' };
export type RuntimePush = { schemaVersion: 1; type: 'RUNTIME_SNAPSHOT'; snapshot: RuntimeSnapshot }
  | { schemaVersion: 1; type: 'OPERATION_FAILED'; error: SproutError };
export const RUNTIME_PORT = 'sprout.runtime.v1';
export type RuntimeClient = Required<PlatformClient>;
