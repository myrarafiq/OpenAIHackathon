import type { SproutResponse, RequestData } from '../contracts';
import { isSproutRequest } from '../contracts/validation';
import { defaultSettings, foundationSummary } from '../platform/defaults';

export function handleRequest(message: unknown): SproutResponse<RequestData[keyof RequestData]> {
  if (!isSproutRequest(message)) {
    return { schemaVersion: 1, requestId: '', ok: false, error: {
      code: 'INVALID_MESSAGE', message: 'Sprout could not understand this request.', retryable: false,
    } };
  }
  return { schemaVersion: 1, requestId: message.requestId, ok: true,
    data: message.type === 'GET_SETTINGS' ? defaultSettings() : foundationSummary() };
}
