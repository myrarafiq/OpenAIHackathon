import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { PetPreferences } from '../platform/pet-preferences';
import { SproutMascot } from './SproutMascot';
import type { MascotMood } from './SproutMascot';
import styles from './pixel-pet.css?inline';

// Preserve existing stored appearance keys; the original look is now mint.
const tints: Record<PetPreferences['coat'], string> = {
  honey: 'none', berry: 'hue-rotate(235deg)',
  lilac: 'hue-rotate(160deg)', moss: 'saturate(1.4) brightness(.92)',
};

type PetProps = { preferences: PetPreferences; className?: string; status?: MascotMood };

export function Pet({ preferences, className = '', status = 'idle' }: PetProps) {
  const [cheeky, setCheeky] = useState(false);
  const lastWink = useRef(-Infinity);
  useEffect(() => {
    if (!cheeky) return;
    const timer = window.setTimeout(() => setCheeky(false), 1800);
    return () => window.clearTimeout(timer);
  }, [cheeky]);
  const mood = status === 'idle' && cheeky ? 'cheeky' : status;
  function greetPointer() {
    if (status !== 'idle' || Date.now() - lastWink.current < 20000) return;
    lastWink.current = Date.now();
    setCheeky(true);
  }
  return <span className={`sprout-pet ${className}`} data-status={status}
    style={{ '--sprout-pet-tint': tints[preferences.coat] } as CSSProperties}
    onPointerEnter={greetPointer}>
    <style>{styles}</style>
    <SproutMascot mood={mood} label={`${preferences.name}, your little Sprout companion`} />
    {preferences.accessory === 'flower' && <svg className="sprout-pixel-daisy" viewBox="0 0 16 16" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
      <path fill="#fff9e8" stroke="#566b3d" strokeWidth="1" d="M6 1h4v4h4v5h-4v4H6v-4H2V5h4z" />
      <path fill="#efc362" d="M6 5h4v5H6z" />
    </svg>}
  </span>;
}
