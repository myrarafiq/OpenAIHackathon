import { describe, expect, it, vi } from 'vitest';
import { createDemoOperations } from './operation-queue';
describe('demo reset ordering', () => {
  it('waits for an accepted send before resetting, then accepts subsequent sends', async () => {
    let finish: () => void = () => {};
    let total = 0;
    const gate = new Promise<void>(resolve => { finish = resolve; });
    let first = true;
    const operations = createDemoOperations(async () => { if (first) { first = false; await gate; } total++; }, async () => { total = 0; }, vi.fn());
    const send = operations.send(); const reset = operations.reset();
    finish(); await send; await reset;
    expect(total).toBe(0);
    await operations.send(); expect(total).toBe(1);
  });
  it('allows reset to recover after a failed send', async () => {
    const reset = vi.fn(async () => {}); const error = vi.fn();
    const operations = createDemoOperations(async () => { throw new Error('failed'); }, reset, error);
    await operations.send(); await operations.reset();
    expect(error).toHaveBeenCalledOnce(); expect(reset).toHaveBeenCalledOnce();
  });
});
