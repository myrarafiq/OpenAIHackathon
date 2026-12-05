import type { ActivityEvent } from './index';
export function validActivityEvent(value: unknown): value is ActivityEvent {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const event = value as Record<string, unknown>;
  const fields = ['schemaVersion','eventId','attemptId','observedAt','kind','workload','explicitRegeneration'];
  return Object.keys(event).length === fields.length && Object.keys(event).every(key => fields.includes(key))
    && event.schemaVersion === 1
    && [event.eventId,event.attemptId].every(id => typeof id === 'string' && /^[\w-]{1,128}$/.test(id))
    && Number.isSafeInteger(event.observedAt) && Number(event.observedAt) > 0
    && ['attempt_started','attempt_completed','attempt_interrupted'].includes(String(event.kind))
    && ['text','unsupported','unknown'].includes(String(event.workload))
    && typeof event.explicitRegeneration === 'boolean';
}
export type ActivityReceipt = { disposition: 'recorded' | 'duplicate' | 'paused' | 'quarantined' };
