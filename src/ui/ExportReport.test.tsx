// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExportReport } from './ExportReport';
import { foundationSummary } from '../platform/defaults';
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe('report download control', () => {
  it('requests a JSON download only on click and handles unavailable snapshots', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const create = vi.fn(() => 'blob:report');
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function(this: HTMLAnchorElement) {
      expect(this.download).toMatch(/^posie-demo-summary-.*\.json$/);
      expect(this.href).toBe('blob:report');
    });
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(<ExportReport summary={foundationSummary()} presentation/>); });
    expect(create).not.toHaveBeenCalled();
    await act(async () => { container.querySelector('button')!.click(); });
    expect(click).toHaveBeenCalledOnce();
    expect(container.textContent).toContain('download requested');
    await act(async () => { root.render(<ExportReport summary={null}/>); });
    expect(container.querySelector('button')!.disabled).toBe(true);
    act(() => root.unmount());
  });
});
