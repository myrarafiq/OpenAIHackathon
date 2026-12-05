// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { DEFAULT_PET_PREFERENCES } from '../platform/pet-preferences';
import { Pet } from './Pet';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

afterEach(() => { document.body.replaceChildren(); });

describe('pixel pet integration', () => {
  it('uses isolated frame clips when multiple mascot instances share a square layout', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => root.render(<><Pet preferences={DEFAULT_PET_PREFERENCES} />
      <Pet preferences={DEFAULT_PET_PREFERENCES} status="thinking" /></>));
    const clips = [...container.querySelectorAll('clipPath')];
    expect(clips).toHaveLength(2);
    expect(new Set(clips.map(clip => clip.id)).size).toBe(2);
    const moods = [...container.querySelectorAll('.sprout-mascot')].map(node => node.getAttribute('data-mood'));
    expect(moods).toEqual(['idle', 'thinking']);
    expect(container.querySelectorAll('image[href^="data:image/png"]')).toHaveLength(2);
    await act(async () => root.unmount());
  });
  it('keeps the paused face and appearance preferences without the removed mood', async () => {
    const container = document.createElement('div');
    const root = createRoot(container);
    await act(async () => root.render(<Pet status="paused" preferences={{ ...DEFAULT_PET_PREFERENCES,
      name: 'Pip', coat: 'berry', accessory: 'none' }} />));
    expect(container.querySelector('.sprout-mascot')?.getAttribute('data-mood')).toBe('paused');
    expect(container.querySelector('[aria-label]')?.getAttribute('aria-label')).toContain('Pip');
    expect(container.querySelector('.sprout-pixel-daisy')).toBeNull();
    expect(container.querySelector('.sprout-pet')?.getAttribute('style')).toContain('hue-rotate');
    await act(async () => root.unmount());
  });
});

// Quiet mode uses the existing mascot still override, including pointer reactions.
it('keeps the mascot still when quiet mode is enabled', async () => {
  const host = document.createElement('div'); document.body.append(host); const root = createRoot(host);
  await act(async () => { root.render(<Pet preferences={{ ...DEFAULT_PET_PREFERENCES, quietMode: true }}/>); });
  expect(host.querySelector('.sprout-mascot')?.hasAttribute('data-still')).toBe(true);
  await act(async () => root.unmount()); host.remove();
});
