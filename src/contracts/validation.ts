import type { SproutRequest } from './index';

export function isSproutRequest(value: unknown): value is SproutRequest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const message = value as Record<string, unknown>;
  return Object.keys(message).every(key => ['schemaVersion', 'requestId', 'type'].includes(key))
    && message.schemaVersion === 1
    && typeof message.requestId === 'string'
    && /^[\w-]{1,128}$/.test(message.requestId)
    && (message.type === 'GET_SUMMARY' || message.type === 'GET_SETTINGS');
}
