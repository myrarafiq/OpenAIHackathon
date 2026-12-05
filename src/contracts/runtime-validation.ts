import { validActivityEvent } from './activity-validation';
import type { RuntimeRequest, SettingsPatch } from './index';
import { isSproutRequest } from './validation';

const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const only = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).every(k => keys.includes(k));
export function validSettingsPatch(v: unknown): v is SettingsPatch {
  return object(v) && only(v, ['enabled','tipsEnabled','theme','onboardingCompleted']) && Object.entries(v).every(([key, value]) =>
    key === 'theme' ? ['system','light','dark'].includes(value as string) : typeof value === 'boolean');
}
export function validPetPatch(v: unknown): boolean {
  return object(v) && only(v, ['name','coat','accessory','position','quietMode']) && Object.entries(v).every(([key,value]) => {
    if (key === 'quietMode') return typeof value === 'boolean';
    if (key === 'name') return typeof value === 'string' && value.length <= 16;
    if (key === 'coat') return ['honey','berry','lilac','moss'].includes(value as string);
    if (key === 'accessory') return ['none','flower'].includes(value as string);
    return object(value) && only(value, ['x','y']) && Object.values(value).every(n => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1);
  });
}
export function isRuntimeRequest(v: unknown): v is RuntimeRequest {
  if (isSproutRequest(v)) return true;
  if (!object(v) || v.schemaVersion !== 1 || typeof v.requestId !== 'string' || !/^[\w-]{1,128}$/.test(v.requestId)) return false;
  if (v.type === 'ACTIVITY_EVENT') return only(v, ['schemaVersion','requestId','type','event']) && validActivityEvent(v.event);
  if (['GET_PET_PREFERENCES','GET_RUNTIME_SNAPSHOT','GET_CAPABILITIES','CLEAR_LOCAL_DATA','RESET_EXTENSION'].includes(v.type as string)) return only(v, ['schemaVersion','requestId','type']);
  return only(v, ['schemaVersion','requestId','type','patch']) &&
    ((v.type === 'UPDATE_SETTINGS' && validSettingsPatch(v.patch)) || (v.type === 'UPDATE_PET_PREFERENCES' && validPetPatch(v.patch)));
}
