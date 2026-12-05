import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { Pet } from '../ui/Pet';
import type { MascotMood } from '../ui/SproutMascot';
import type { PetPreferences } from '../platform/pet-preferences';

const roots = new Map<Element, Root>();
const coats: Record<string, PetPreferences['coat']> = {
  '#f3d7b5': 'honey', '#f2bfc5': 'berry', '#d8c9e8': 'lilac', '#c8d9ac': 'moss',
};

export function renderDemoPets(appearance: { name: string; coat: string; accessory: string }, status: string) {
  const mood: MascotMood = status === 'working' ? 'thinking' : status === 'paused' ? 'paused' : 'idle';
  const preferences: PetPreferences = {
    name: appearance.name, coat: coats[appearance.coat] ?? 'honey',
    accessory: appearance.accessory === 'none' ? 'none' : 'flower',
    quietMode: false,
    position: { x: .9, y: .76 },
  };
  document.querySelectorAll('.pet-face').forEach(node => {
    let root = roots.get(node);
    if (!root) { root = createRoot(node); roots.set(node, root); }
    root.render(<Pet preferences={preferences} status={mood} />);
  });
}
