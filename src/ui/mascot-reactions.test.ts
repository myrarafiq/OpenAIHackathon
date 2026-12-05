import { describe, expect, it } from 'vitest';
import { shouldShowTargetReaction } from './mascot-reactions';

const crossing = { enabled: true, alreadyShown: false, responseCompleted: true,
  coverage: 'complete' as const, previousWh: 2.7, nextWh: 3, personalTargetWh: 3 };

describe('personal target reaction', () => {
  it('reacts once when a completed response crosses the chosen target', () => {
    expect(shouldShowTargetReaction(crossing)).toBe(true);
    expect(shouldShowTargetReaction({ ...crossing, previousWh: 3, nextWh: 3.3 })).toBe(false);
    expect(shouldShowTargetReaction({ ...crossing, alreadyShown: true })).toBe(false);
  });
  it('stays quiet below target, while streaming, when disabled, or without coverage', () => {
    for (const change of [{ nextWh: 2.9 }, { responseCompleted: false }, { enabled: false },
      { coverage: 'partial' as const }, { coverage: 'none' as const }, { nextWh: null },
      { personalTargetWh: null }, { personalTargetWh: 0 }, { personalTargetWh: NaN },
      { previousWh: -1 }, { nextWh: Infinity }]) {
      expect(shouldShowTargetReaction({ ...crossing, ...change })).toBe(false);
    }
  });
});
