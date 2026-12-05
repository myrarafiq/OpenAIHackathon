import { emptyGuidance, transition } from './engine';
import type { GuidanceAction, GuidanceState, TipId } from './engine';
export const GUIDANCE_KEY = 'sprout.guidance.v1';
export type GuidanceResult = { state: GuidanceState; claimed: TipId | null };
export interface GuidanceClient {
  act(action: GuidanceAction): Promise<GuidanceResult>;
  subscribe(listener: () => void): () => void;
}
const id = (value: unknown) => typeof value === 'string' && /^[\w-]{1,128}$/.test(value);
export function validAction(value: unknown): value is GuidanceAction {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const action = value as Record<string, unknown>;
  if (action.kind === 'read') return Object.keys(action).length === 1;
  if (action.kind === 'enabled') return Object.keys(action).length === 2 && typeof action.enabled === 'boolean';
  if (action.kind === 'dismiss') return Object.keys(action).length === 2 && id(action.sessionId);
  if (action.kind !== 'claim' || Object.keys(action).length !== 2 || !action.evidence || typeof action.evidence !== 'object') return false;
  const evidence = action.evidence as Record<string, unknown>;
  return Object.keys(evidence).length === 6 && id(evidence.sessionId)
    && ['completed', 'regenerations'].every(key => Number.isSafeInteger(evidence[key]) && Number(evidence[key]) >= 0)
    && ['afterCompletion', 'typing', 'streaming'].every(key => typeof evidence[key] === 'boolean');
}
// Corrupt local state fails safely to tips off rather than re-showing claimed tips.
export function parseGuidance(value: unknown): GuidanceState {
  if (value === undefined || value === null) return emptyGuidance();
  const state = value as GuidanceState;
  if (typeof state.enabled !== 'boolean' || !state.sessions || typeof state.sessions !== 'object') return { enabled: false, sessions: {} };
  const sessions = Object.entries(state.sessions).filter(([key, record]) => id(key) && record && ['clarify', 'detail'].includes(record.tip)
    && typeof record.dismissed === 'boolean' && Number.isFinite(record.at));
  return { enabled: state.enabled, sessions: Object.fromEntries(sessions) };
}
// Preview history is module-local, never stored alongside real extension data.
let preview = emptyGuidance();
const previewListeners = new Set<() => void>();
let previewQueue: Promise<unknown> = Promise.resolve();
export const previewGuidance: GuidanceClient = {
  act: action => {
    const operation = previewQueue.then(() => {
      const result = transition(preview, action); preview = result.state;
      if (action.kind !== 'read') previewListeners.forEach(listener => listener());
      return structuredClone(result);
    });
    previewQueue = operation.catch(() => {}); return operation;
  },
  subscribe: listener => { previewListeners.add(listener); return () => { previewListeners.delete(listener); }; },
};
export const extensionGuidance: GuidanceClient = {
  act: async action => {
    const result = await chrome.runtime.sendMessage({ type: 'GUIDANCE', action });
    if (!result?.ok) throw new Error('Tips could not be saved. Try again.');
    return result.data as GuidanceResult;
  },
  subscribe: listener => {
    const changed = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === 'local' && GUIDANCE_KEY in changes) listener();
    };
    chrome.storage.onChanged.addListener(changed);
    return () => chrome.storage.onChanged.removeListener(changed);
  },
};
export const guidanceClient = (demo: boolean) => demo ? previewGuidance : extensionGuidance;
