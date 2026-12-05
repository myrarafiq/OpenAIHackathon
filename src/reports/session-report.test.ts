import { describe, expect, it } from 'vitest';
import { foundationSummary } from '../platform/defaults';
import { createSessionReport, serializeSessionReport } from './session-report';
const now = new Date('2026-12-05T20:00:00Z');
describe('shareable session report', () => {
  it('retains null energy and incomplete coverage without inventing zero', () => {
    const summary = foundationSummary();
    summary.session.estimatedWh = null; summary.session.coverage = 'none';
    const report = createSessionReport(summary, undefined, false, now);
    expect(report.session.estimatedWh).toBeNull();
    expect(report.session.coverage).toBe('none');
    expect(report.recordedRegenerations).toBeNull();
    expect(report.source).toBe('prototype-runtime');
  });
  it('explicitly distinguishes send-intent presentation figures from completed exchanges', () => {
    const report = createSessionReport(foundationSummary(), [], true, now);
    expect(report.simulated).toBe(true);
    expect(report.source).toBe('presentation-send-proxy');
    expect(report.session.countBasis).toBe('submission-intent');
    expect(report.methodology.note).toContain('completion');
  });
  it('exports only allowlisted fields even if runtime input contains unexpected content', () => {
    const summary = { ...foundationSummary(), sessionId: 'private-session-id', prompt: 'secret prompt', conversationUrl: 'https://chatgpt.com/c/private' };
    const result = serializeSessionReport(summary, undefined, false, now);
    expect(result.filename).toBe('posie-summary-2026-12-05.json');
    expect(result.json).not.toContain('secret prompt');
    expect(result.json).not.toContain('private-session-id');
    expect(result.json).not.toContain('chatgpt.com');
    expect(JSON.parse(result.json).product).toBe('Posie');
  });
  it('rejects corrupted numbers instead of exporting a misleading report', () => {
    const summary = foundationSummary(); summary.session.estimatedWh = NaN;
    expect(() => createSessionReport(summary, [], false, now)).toThrow();
  });
});
