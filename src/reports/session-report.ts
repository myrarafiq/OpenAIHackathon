import type { EnergySummary, SessionSummary, StoredAttempt } from '../contracts';
export type ReportSource = 'presentation-send-proxy' | 'demo-fixture' | 'prototype-runtime';

function energyReport(energy: EnergySummary, submissionBased: boolean) {
  if (energy.estimatedWh !== null && (!Number.isFinite(energy.estimatedWh) || energy.estimatedWh < 0)) throw new Error('Invalid energy estimate');
  for (const count of [energy.eligibleCompletedAttempts, energy.interruptedAttempts, energy.unsupportedAttempts, energy.unknownAttempts]) {
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid activity count');
  }
  if (!['complete', 'partial', 'none'].includes(energy.coverage)) throw new Error('Invalid coverage');
  return {
    estimatedWh: energy.estimatedWh,
    countedActivity: energy.eligibleCompletedAttempts,
    countBasis: submissionBased ? 'submission-intent' : 'eligible-completed-exchanges',
    interruptedAttempts: energy.interruptedAttempts,
    unsupportedAttempts: energy.unsupportedAttempts,
    unclassifiedAttempts: energy.unknownAttempts,
    coverage: energy.coverage,
  };
}

/** Explicit allowlist: no prompt/answer text, URLs, IDs, account or pet preferences. */
export function createSessionReport(summary: SessionSummary, attempts: StoredAttempt[] | undefined, presentation = false, now = new Date()) {
  const source: ReportSource = presentation ? 'presentation-send-proxy' : summary.demo ? 'demo-fixture' : 'prototype-runtime';
  const records = attempts?.filter(attempt => attempt.sessionId === summary.sessionId);
  return {
    schemaVersion: 1,
    product: 'Posie',
    exportedAt: now.toISOString(),
    source,
    simulated: presentation || summary.demo,
    hasCurrentSession: summary.sessionId !== null,
    observationStatus: ['active', 'paused', 'unavailable', 'unsupported'].includes(summary.observationStatus) ? summary.observationStatus : 'unavailable',
    generationStatus: summary.generationStatus === 'generating' ? 'generating' : 'idle',
    session: energyReport(summary.session, presentation),
    today: energyReport(summary.today, presentation),
    recordedRegenerations: records ? records.filter(attempt => attempt.explicitRegeneration).length : null,
    methodology: {
      measuredElectricity: false,
      prototypeWhPerExchange: .3,
      note: presentation
        ? 'Illustrative submission-intent proxy. A send can fail or be interrupted; assistant completion and workload eligibility are not verified.'
        : summary.demo ? 'Simulated demonstration data, separate from real usage.' : 'Prototype runtime snapshot. Unavailable estimates remain null; exported data does not validate live accounting.',
      limitations: 'Real consumption varies by model, workload and infrastructure. This report establishes no verified energy savings or carbon emissions.',
    },
  };
}

export function serializeSessionReport(summary: SessionSummary, attempts?: StoredAttempt[], presentation = false, now = new Date()) {
  const report = createSessionReport(summary, attempts, presentation, now);
  return { filename: `posie-${report.simulated ? 'demo-' : ''}summary-${report.exportedAt.slice(0, 10)}.json`,
    json: JSON.stringify(report, null, 2) + '\n' };
}
