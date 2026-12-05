import { describe, expect, it } from 'vitest';
import { SendGate } from './observe-sends';

describe('presentation send deduplication', () => {
  it('counts a key/click/submit sequence once, then accepts another send', () => {
    const gate = new SendGate();
    expect(gate.accept(true, true, 1000)).toBe(true);
    expect(gate.accept(true, true, 1010)).toBe(false);
    expect(gate.accept(true, true, 1020)).toBe(false);
    expect(gate.accept(true, true, 2000)).toBe(true);
  });
  it('ignores synthetic and ineligible events without suppressing a valid send', () => {
    const gate = new SendGate();
    expect(gate.accept(false, true, 1000)).toBe(false);
    expect(gate.accept(true, false, 1001)).toBe(false);
    expect(gate.accept(true, true, 1002)).toBe(true);
  });
});
