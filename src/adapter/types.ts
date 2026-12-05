import type { ActivityEvent, Workload } from '../contracts';

// Ephemeral structural metadata only. Keys and routeKey never leave the adapter.
export type TurnSignal = {
  key: string;
  role: 'user' | 'assistant';
  workload: Workload;
  streaming: boolean;
  finished: boolean;
  failed: boolean;
};

export type PageSignals = {
  routeKey: string;
  available: boolean;
  generating: boolean;
  turns: TurnSignal[];
  composerWorkload: Workload;
};

export type CoverageGap = 'uninitiated-generation' | 'unconfirmed-completion'
  | 'unsupported-workload' | 'unknown-workload' | 'navigation' | 'page-unavailable'
  | 'response-error' | 'timeout';

export type AdapterState = {
  status: 'paused' | 'ready' | 'generating' | 'unavailable';
  reason?: CoverageGap;
};

export type AdapterCallbacks = {
  onEvent(event: ActivityEvent): void;
  onState(state: AdapterState): void;
  onCoverageGap(reason: CoverageGap): void;
};

export interface PageAdapter {
  setEnabled(enabled: boolean): void;
  retry(): void;
  getState(): AdapterState;
  dispose(): void;
}
