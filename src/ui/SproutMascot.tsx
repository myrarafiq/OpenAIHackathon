import { useId } from 'react';
import sprite from '../assets/sprout-mascot.png?inline';
import emotions from '../assets/sprout-emotions.png?inline';
import styles from './SproutMascot.css?inline';

export type MascotMood = 'idle' | 'wave' | 'thinking' | 'delighted' | 'paused' | 'unavailable'
  | 'sad' | 'cheeky' | 'surprised';

export interface SproutMascotProps {
  mood?: MascotMood;
  /** Width in CSS pixels. The transparent sprite viewport is slightly taller. */
  size?: number;
  /** Omit when adjacent copy already describes the status. */
  label?: string;
  /** Useful for a user-controlled motion preference in addition to OS settings. */
  still?: boolean;
}

const frames: Record<MascotMood, number> = {
  idle: 0, wave: 2, thinking: 3, delighted: 4, paused: 5, unavailable: 0,
  sad: 0, cheeky: 2, surprised: 4,
};
const emotionMoods = new Set<MascotMood>(['sad', 'cheeky', 'surprised']);

/** Presentation only: never infers observation, energy, or coverage from a pose. */
export function SproutMascot({ mood = 'idle', size = 64, label, still = false }: SproutMascotProps) {
  const clipId = `sprout-frame-${useId().replace(/:/g, '')}`;
  return <span className="sprout-mascot" data-mood={mood} data-still={still || undefined}
    style={{ width: size, height: size * 500 / 362 }}>
    {/* Inline styles keep the component usable inside Sprout's Shadow DOM. */}
    <style>{styles}</style>
    <svg className="sprout-mascot__body" viewBox="0 100 362 500"
      width="100%" height="100%" role={label ? 'img' : undefined}
      aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <defs><clipPath id={clipId}><rect x="0" y="100" width="362" height="500" /></clipPath></defs>
      <g clipPath={`url(#${clipId})`}>
        <g transform={`translate(${-frames[mood] * 362} 0)`}>
          <image className="sprout-mascot__sprite" href={emotionMoods.has(mood) ? emotions : sprite} width="2172" height="724" />
        </g>
      </g>
    </svg>
  </span>;
}
