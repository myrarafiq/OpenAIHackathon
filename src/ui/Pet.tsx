import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import type { PetPreferences } from '../platform/pet-preferences';

const coats: Record<PetPreferences['coat'], string> = {
  honey: '#f3d7b5', berry: '#f2bfc5', lilac: '#d8c9e8', moss: '#c8d9ac',
};

type PetProps = { preferences: PetPreferences; className?: string; status?: 'idle' | 'thinking' | 'paused' };

export function Pet({ preferences, className = '', status = 'idle' }: PetProps) {
  const petRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const followPointer = (event: PointerEvent) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const pet = petRef.current;
      if (!pet) return;
      const bounds = pet.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width * 32;
      const y = (event.clientY - bounds.top) / bounds.height * 32;
      pet.querySelectorAll<SVGRectElement>('.sprout-pupil').forEach((pupil) => {
        const baseX = Number(pupil.dataset.baseX);
        const baseY = Number(pupil.dataset.baseY);
        const angle = Math.atan2(y - baseY, x - baseX);
        const distance = Math.min(1, Math.hypot(x - baseX, y - baseY) / 12);
        pupil.setAttribute('x', String(Number(pupil.dataset.homeX) + Math.round(Math.cos(angle) * distance)));
        pupil.setAttribute('y', String(Number(pupil.dataset.homeY) + Math.round(Math.sin(angle) * distance)));
      });
    };
    window.addEventListener('pointermove', followPointer, { passive: true });
    return () => window.removeEventListener('pointermove', followPointer);
  }, []);

  return <svg className={`sprout-pet ${className}`} data-status={status} viewBox="0 0 32 32" shapeRendering="crispEdges"
    ref={petRef}
    style={{ '--pet-coat': coats[preferences.coat] } as CSSProperties & { '--pet-coat': string }}
    role="img" aria-label={`${preferences.name}, your little Sprout companion`}>
    <g className="pet-leaves"><path d="M14 12h-2v-2h-2V6h4v2h2v4Zm2-1h2V9h2V5h-4v2h-2v3h2Z"/></g>
    <path className="pet-stem" d="M15 10h2v4h-2z"/>
    <path className="pet-outline" d="M10 12h12v2h4v4h2v8h-2v4h-4v2H8v-2H6v-4H4v-8h2v-4h4z"/>
    <path className="pet-body" d="M10 14h12v2h4v4h-2v6h-4v2H10v-2H8v-4H6v-6h2v-2h2z"/>
    <g className="pet-eye"><path className="pet-white" d="M9 18h6v6H9z"/><rect className="sprout-pupil" data-base-x="11.5" data-base-y="21" data-home-x="10" data-home-y="19" x="10" y="19" width="3" height="4"/><path className="pet-glint" d="M10 19h1v1h-1z"/></g>
    <g className="pet-eye"><path className="pet-white" d="M19 18h6v6h-6z"/><rect className="sprout-pupil" data-base-x="21.5" data-base-y="21" data-home-x="20" data-home-y="19" x="20" y="19" width="3" height="4"/><path className="pet-glint" d="M20 19h1v1h-1z"/></g>
    <path className="pet-cheeks" d="M6 25h3v1H6zm17 0h3v1h-3z"/>
    <path className="pet-smile" d="M14 26h2v1h2v-1h1v2h-2v1h-2v-1h-1z"/>
    {preferences.accessory === 'flower' && <g className="pet-flower"><path d="M25 10h2v2h2v2h-2v2h-2v-2h-2v-2h2z"/><path className="flower-center" d="M25 12h2v2h-2z"/></g>}
  </svg>;
}
