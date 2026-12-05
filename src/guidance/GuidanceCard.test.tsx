// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GuidanceCard } from './GuidanceCard';
import { fixture } from '../demo/guidance-fixtures';
import { previewGuidance } from './storage';
let dispose = () => {};
afterEach(() => { act(() => dispose()); document.body.replaceChildren(); vi.unstubAllGlobals(); });
async function harness(serial: number) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  await previewGuidance.act({ kind: 'enabled', enabled: true });
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container); dispose = () => root.unmount();
  const snapshot = fixture('Multiple exchanges', serial);
  async function render(typing = false) { await act(async () => { root.render(<GuidanceCard snapshot={structuredClone(snapshot)} typing={typing}/>); }); }
  await render();
  return { container, snapshot, render };
}
describe('guidance interactions', () => {
  it('does not show on initial history; retains the same tip across later completions; hides during typing/streaming', async () => {
    const { container, snapshot, render } = await harness(9001);
    expect(container.querySelector('.guidance-tip')).toBeNull();
    snapshot.summary.session.eligibleCompletedAttempts++;
    await render(); expect(container.querySelector('.guidance-tip')?.textContent).toContain('level of detail');
    await render(true); expect(container.querySelector('.guidance-tip')).toBeNull();
    snapshot.summary.generationStatus = 'generating';
    await render(); expect(container.querySelector('.guidance-tip')).toBeNull();
    snapshot.summary.generationStatus = 'idle'; snapshot.summary.session.eligibleCompletedAttempts++;
    await render(); expect(container.querySelector('.guidance-tip')?.textContent).toContain('level of detail');
    const gotIt = [...container.querySelectorAll('button')].find(button => button.textContent === 'Got it')!;
    await act(async () => { gotIt.click(); });
    snapshot.summary.session.eligibleCompletedAttempts++;
    await render(); expect(container.querySelector('.guidance-tip')).toBeNull();
  });
  it('holds an eligible completion until typing stops', async () => {
    const { container, snapshot, render } = await harness(9002);
    snapshot.summary.session.eligibleCompletedAttempts++;
    await render(true); expect(container.querySelector('.guidance-tip')).toBeNull();
    await render(false); expect(container.querySelector('.guidance-tip')).not.toBeNull();
  });
});
