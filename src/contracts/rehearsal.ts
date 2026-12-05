import type { ActivityEvent, SessionSummary } from './index';

// Explicitly isolated from real observation/accounting. No arbitrary event payloads.
export type RehearsalAction = 'start' | 'complete' | 'replay' | 'reset';
export type RehearsalRequest = { type: 'REHEARSAL'; action: RehearsalAction; requestId: string };
export type RehearsalReply = { requestId: string; summary: SessionSummary };
export function isRehearsalRequest(value: unknown): value is RehearsalRequest {
  if (!value || typeof value !== 'object') return false;
  const request = value as Record<string, unknown>;
  return Object.keys(request).length === 3 && request.type === 'REHEARSAL'
    && typeof request.requestId === 'string' && /^[\w-]{1,128}$/.test(request.requestId)
    && ['start', 'complete', 'replay', 'reset'].includes(String(request.action));
}
export type RehearsalState = { events: ActivityEvent[]; attemptId: string | null };
