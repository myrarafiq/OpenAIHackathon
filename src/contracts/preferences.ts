export type PetPreferences = {
  name: string;
  coat: 'honey' | 'berry' | 'lilac' | 'moss';
  accessory: 'flower' | 'none';
  quietMode: boolean;
  position: { x: number; y: number };
};
export type PetPatch = Partial<Omit<PetPreferences, 'position'>> & { position?: Partial<PetPreferences['position']> };
export const PET_KEY = 'sprout.petPreferences.v1';
export const DEFAULT_PET_PREFERENCES: PetPreferences = {
  name: 'Posie', coat: 'honey', accessory: 'flower', quietMode: false, position: { x: .9, y: .76 },
};
export function parsePet(value: unknown): PetPreferences {
  const p = value && typeof value === 'object' ? value as Partial<PetPreferences> : {};
  const coordinate = (v: unknown, fallback: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const name = typeof p.name === 'string' ? p.name.trim().slice(0,16) : '';
  // Migrate the previous factory name while preserving custom pet names.
  return { name: !name || name === 'Sprout' ? 'Posie' : name,
    coat: ['honey','berry','lilac','moss'].includes(p.coat ?? '') ? p.coat! : 'honey',
    accessory: p.accessory === 'none' ? 'none' : 'flower',
    quietMode: p.quietMode === true,
    position: { x: coordinate(p.position?.x, .9, .04, .96), y: coordinate(p.position?.y, .76, .06, .94) } };
}
