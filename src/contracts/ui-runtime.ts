import type { SessionSummary, SproutSettings, StoredAttempt } from './index';

// Proposed additive UI contract. Builder A must implement/advertise each capability.
export type UICapabilities = {
  observationControl: boolean;
  subscriptions: boolean;
  activeTabSession: boolean;
  orderedAttempts: boolean;
};
export const READ_ONLY_CAPABILITIES: UICapabilities = {
  observationControl: false, subscriptions: false, activeTabSession: false, orderedAttempts: false,
};
export type UIScope = 'sender-tab' | 'active-tab';
export type UISnapshot = {
  summary: SessionSummary;
  settings: SproutSettings;
  // Absent means unavailable; empty means there are no attempts in this scope.
  attempts?: StoredAttempt[];
};
export type UICommand = (
  { type: 'GET_UI_CAPABILITIES' }
  | { type: 'GET_UI_SNAPSHOT'; scope: UIScope }
  | { type: 'SET_OBSERVATION'; enabled: boolean; scope: UIScope }
);
export type UIRequest = { schemaVersion: 1; requestId: string } & UICommand;
export type UIStreamMessage = { type: 'UI_SNAPSHOT'; snapshot: UISnapshot };
