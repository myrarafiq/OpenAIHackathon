import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerGuidance } from './background';
import { GUIDANCE_KEY } from './storage';
afterEach(() => vi.unstubAllGlobals());
describe('guidance persistence boundary', () => {
  it('serializes competing surface claims and persists disablement without conversation data', async () => {
    let listener: (message: unknown, sender: { id: string }, reply: (value: any) => void) => boolean = () => false;
    const stored: Record<string, unknown> = {};
    vi.stubGlobal('chrome', { runtime: { id: 'sprout', onMessage: { addListener: (next: typeof listener) => { listener = next; } } },
      storage: { local: { get: async () => structuredClone(stored), set: async (value: object) => Object.assign(stored, value) } } });
    registerGuidance();
    const send = (action: unknown) => new Promise<any>(resolve => listener({ type: 'GUIDANCE', action }, { id: 'sprout' }, resolve));
    const claim = { kind: 'claim', evidence: { sessionId: 'same-session', completed: 3, regenerations: 0, afterCompletion: true, typing: false, streaming: false } };
    const results = await Promise.all([send(claim), send(claim)]);
    expect(results.filter(result => result.data.claimed)).toHaveLength(1);
    await send({ kind: 'enabled', enabled: false });
    expect((await send({ kind: 'read' })).data.state.enabled).toBe(false);
    expect(Object.keys(stored)).toEqual([GUIDANCE_KEY]);
    const reply = vi.fn(); listener({ type: 'GUIDANCE', action: { kind: 'read' } }, { id: 'foreign' }, reply);
    expect(reply).toHaveBeenCalledWith({ ok: false });
    expect((await send({ ...claim, prompt: 'bad' })).ok).toBe(false);
  });
});
