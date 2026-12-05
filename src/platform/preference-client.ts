import { createChromeClient } from './chrome-client';
import { PET_KEY, parsePet } from '../contracts/preferences';
import type { PetPatch } from '../contracts/preferences';
export { DEFAULT_PET_PREFERENCES } from '../contracts/preferences';
export type { PetPreferences } from '../contracts/preferences';
const extension = () => typeof chrome !== 'undefined' && !!chrome.runtime?.id;
export async function getPetPreferences() {
  if (extension()) return createChromeClient().getPetPreferences();
  try { return parsePet(JSON.parse(localStorage.getItem(PET_KEY) ?? 'null')); } catch { return parsePet(null); }
}
export async function setPetPreferences(patch: PetPatch) {
  if (extension()) return createChromeClient().updatePetPreferences(patch);
  const current = await getPetPreferences();
  const next = parsePet({ ...current, ...patch, position: { ...current.position, ...patch.position } });
  try { localStorage.setItem(PET_KEY, JSON.stringify(next)); } catch { /* Preview remains usable. */ }
  return next;
}
export function subscribePetPreferences(onChange: (value: ReturnType<typeof parsePet>) => void) {
  if (extension()) return createChromeClient().subscribe(snapshot => onChange(snapshot.petPreferences), () => {});
  const listener = (event: StorageEvent) => {
    if (event.key === PET_KEY) { try { onChange(parsePet(JSON.parse(event.newValue ?? 'null'))); } catch { onChange(parsePet(null)); } }
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
