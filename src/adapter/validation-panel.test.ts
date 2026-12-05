// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mountAdapterValidation } from './validation-panel';
import type { AdapterCallbacks } from './types';

describe('developer validation panel boundary', () => {
  function setup() {
    const host = document.createElement('div');
    document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    const adapter = { setEnabled: vi.fn(), retry: vi.fn(), getState: vi.fn(), dispose: vi.fn() };
    let callbacks!: AdapterCallbacks;
    const dispose = mountAdapterValidation(shadow, value => { callbacks = value; return adapter; });
    return { host, shadow, adapter, callbacks, dispose };
  }

  it('does not start observation on mount or on synthetic page clicks', () => {
    const { shadow, adapter, dispose, host } = setup();
    expect(adapter.setEnabled).not.toHaveBeenCalled();
    const start = Array.from(shadow.querySelectorAll('button')).find(button => button.textContent === 'Start validation')!;
    start.click();
    expect(adapter.setEnabled).not.toHaveBeenCalled();
    expect(shadow.textContent).toContain('Observation off');
    dispose(); dispose();
    expect(adapter.dispose).toHaveBeenCalledTimes(1);
    expect(shadow.childNodes).toHaveLength(0);
    host.remove();
  });

  it('bounds the log and excludes identifiers, model labels and page strings', () => {
    const { shadow, callbacks, dispose, host } = setup();
    for (let i = 0; i < 150; i++) callbacks.onEvent({ schemaVersion: 1,
      eventId: `secret-event-${i}`, attemptId: `secret-attempt-${i}`, observedAt: 123,
      kind: 'attempt_completed', workload: 'unknown', explicitRegeneration: false,
      visibleModelLabel: '<img onerror=bad()>private-page-string',
    });
    expect(shadow.querySelectorAll('li')).toHaveLength(100);
    expect(shadow.textContent).not.toMatch(/secret-event|secret-attempt|private-page-string/);
    expect(shadow.querySelector('img')).toBeNull();
    expect(shadow.textContent).toContain('attempt_completed; unknown');
    dispose(); host.remove();
  });

  it('exposes detector failure and coverage with no numeric energy figure', () => {
    const { shadow, callbacks, dispose, host } = setup();
    callbacks.onCoverageGap('page-unavailable');
    callbacks.onState({ status: 'unavailable', reason: 'page-unavailable' });
    expect(shadow.querySelector('[role="status"]')?.textContent).toContain('unavailable (page-unavailable)');
    expect(shadow.textContent).toContain('Coverage gap: page-unavailable');
    expect(shadow.textContent).not.toMatch(/\d+\.?\d*\s*Wh/);
    dispose(); host.remove();
  });
});
