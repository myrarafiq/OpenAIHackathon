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
      const x = (event.clientX - bounds.left) / bounds.width * 64;
      const y = (event.clientY - bounds.top) / bounds.height * 64;
      pet.querySelectorAll<SVGCircleElement>('.sprout-pupil').forEach((pupil) => {
      const baseX = Number(pupil.dataset.baseX);
      const baseY = Number(pupil.dataset.baseY);
      const angle = Math.atan2(y - baseY, x - baseX);
      const distance = Math.min(1.8, Math.hypot(x - baseX, y - baseY) / 8);
      pupil.setAttribute('cx', String(baseX + Math.cos(angle) * distance));
      pupil.setAttribute('cy', String(baseY + Math.sin(angle) * distance));
      });
    };
    window.addEventListener('pointermove', followPointer, { passive: true });
    return () => window.removeEventListener('pointermove', followPointer);
  }, []);

  return <svg className={`sprout-pet ${className}`} data-status={status} viewBox="0 0 64 64"
    ref={petRef}
    style={{ '--pet-coat': coats[preferences.coat] } as CSSProperties & { '--pet-coat': string }}
    role="img" aria-label={`${preferences.name}, your little Sprout companion`}>
    <path className="pet-leaves" d="M32 22c-3-8-1-13 4-15 2 6 1 10-4 15Zm-1 0c-7-3-9-7-6-12 5 2 7 6 6 12Z"/>
    <path className="pet-stem" d="M32 18v8"/>
    <circle className="pet-body" cx="32" cy="39" r="21"/>
    <g className="pet-eye"><ellipse className="pet-white" cx="25" cy="38" rx="4.5" ry="5.3"/><circle className="sprout-pupil" data-base-x="25" data-base-y="38" cx="25" cy="38" r="2.5"/><circle className="pet-glint" cx="26" cy="36.5" r=".8"/></g>
    <g className="pet-eye"><ellipse className="pet-white" cx="39" cy="38" rx="4.5" ry="5.3"/><circle className="sprout-pupil" data-base-x="39" data-base-y="38" cx="39" cy="38" r="2.5"/><circle className="pet-glint" cx="40" cy="36.5" r=".8"/></g>
    <path className="pet-cheeks" d="M16 44c2-2 5-2 7 0m18 0c2-2 5-2 7 0"/>
    <path className="pet-smile" d="M29 46c2 2 4 2 6 0"/>
    {preferences.accessory === 'flower' && <g className="pet-flower"><circle cx="49" cy="20" r="3.5"/><circle cx="54" cy="20" r="3.5"/><circle cx="51.5" cy="16" r="3.5"/><circle cx="51.5" cy="24" r="3.5"/><circle className="flower-center" cx="51.5" cy="20" r="2.6"/></g>}
  </svg>;
}
