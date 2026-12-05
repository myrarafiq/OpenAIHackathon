export type PetPreferences = {
  name: string;
  coat: 'honey' | 'berry' | 'lilac' | 'moss';
  accessory: 'flower' | 'none';
  position: { x: number; y: number };
};

export const DEFAULT_PET_PREFERENCES: PetPreferences = {
  name: 'Sprout', coat: 'honey', accessory: 'flower', position: { x: 0.9, y: 0.76 },
};

const storageKey = 'sprout.petPreferences.v1';
const coats = new Set<PetPreferences['coat']>(['honey', 'berry', 'lilac', 'moss']);

function parse(value: unknown): PetPreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return DEFAULT_PET_PREFERENCES;
  const candidate = value as Partial<PetPreferences>;
  const position = candidate.position && typeof candidate.position === 'object'
    ? candidate.position : DEFAULT_PET_PREFERENCES.position;
  const x = typeof position.x === 'number' && Number.isFinite(position.x) ? position.x : DEFAULT_PET_PREFERENCES.position.x;
  const y = typeof position.y === 'number' && Number.isFinite(position.y) ? position.y : DEFAULT_PET_PREFERENCES.position.y;
  return {
    name: typeof candidate.name === 'string' ? candidate.name.trim().slice(0, 16) || 'Sprout' : 'Sprout',
    coat: coats.has(candidate.coat as PetPreferences['coat']) ? candidate.coat as PetPreferences['coat'] : 'honey',
    accessory: candidate.accessory === 'none' ? 'none' : 'flower',
    position: { x: Math.min(.96, Math.max(.04, x)), y: Math.min(.94, Math.max(.06, y)) },
  };
}

export async function getPetPreferences(): Promise<PetPreferences> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const result = await chrome.storage.local.get(storageKey);
    return parse(result[storageKey]);
  }
  try { return parse(JSON.parse(localStorage.getItem(storageKey) || 'null')); }
  catch { return DEFAULT_PET_PREFERENCES; }
}

export async function setPetPreferences(value: PetPreferences): Promise<PetPreferences> {
  const preferences = parse(value);
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({ [storageKey]: preferences });
  } else {
    try { localStorage.setItem(storageKey, JSON.stringify(preferences)); }
    catch { /* The UI remains usable if browser storage is disabled. */ }
  }
  return preferences;
}

export function subscribePetPreferences(onChange: (value: PetPreferences) => void): () => void {
  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
      if (area === 'local' && storageKey in changes) onChange(parse(changes[storageKey].newValue));
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }
  const listener = (event: StorageEvent) => {
    if (event.key === storageKey) {
      try { onChange(parse(JSON.parse(event.newValue || 'null'))); } catch { onChange(DEFAULT_PET_PREFERENCES); }
    }
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
