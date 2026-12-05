import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { EnergyView, ledComparison, statusText } from './EnergyView';
import { emptyEnergy, foundationSummary } from '../platform/defaults';
describe('energy presentation', () => {
  it('converts Wh using the stated 10 W power', () => {
    expect(ledComparison(.9)).toBe('About 5.4 minutes of a 10 W LED');
    expect(ledComparison(.03)).toBe('About 10.8 seconds of a 10 W LED');
    expect(ledComparison(null)).toBe('No numeric estimate available');
  });
  it('keeps unknown energy distinct from zero and displays all coverage gaps', () => {
    const html = renderToStaticMarkup(<EnergyView label="Session" trail energy={{ ...emptyEnergy(), estimatedWh: null, interruptedAttempts: 1, unsupportedAttempts: 2, unknownAttempts: 3, coverage: 'none' }}/>);
    expect(html).toContain('—');
    expect(html).toContain('1 interrupted response is excluded.');
    expect(html).toContain('2 unsupported attempts are excluded.');
    expect(html).toContain('3 unclassified attempts are excluded.');
    expect(html).not.toContain('0 minutes');
  });
  it('bounds the rendered trail while retaining its full text count', () => {
    const html = renderToStaticMarkup(<EnergyView label="Session" trail energy={{ ...emptyEnergy(), eligibleCompletedAttempts: 1000, estimatedWh: 300 }}/>);
    expect(html.match(/class="attempt-mark completed"/g)).toHaveLength(12);
    expect(html).toContain('1000 completed');
  });
  it('prioritizes paused and unavailable states over generation', () => {
    expect(statusText({ ...foundationSummary(), generationStatus: 'generating' })).toBe('Observation paused');
    expect(statusText({ ...foundationSummary(), observationStatus: 'unavailable' })).toBe('Can’t observe this chat');
  });
});

describe('ordered attempts', () => {
  it('orders actual timestamps and displays explicit regeneration without inventing marks', () => {
    const base = { sessionId: 's', tabSessionId: 't', status: 'completed' as const, workload: 'text' as const, explicitRegeneration: false };
    const html = renderToStaticMarkup(<EnergyView energy={emptyEnergy()} label="Session" trail attempts={[
      { ...base, attemptId: 'second', startedAt: 2000, explicitRegeneration: true },
      { ...base, attemptId: 'first', startedAt: 1000, status: 'interrupted' },
    ]}/>);
    expect(html.indexOf('interrupted')).toBeLessThan(html.indexOf('Regeneration'));
    expect(html).toContain('Chronological attempt trail');
    expect(html).not.toContain('Grouped by status');
  });
});
