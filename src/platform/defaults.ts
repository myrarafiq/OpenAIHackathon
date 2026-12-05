import type { EnergySummary, SessionSummary, SproutSettings } from '../contracts';

export function defaultSettings(): SproutSettings {
  return { enabled: false, tipsEnabled: true, theme: 'system', onboardingCompleted: false, retentionDays: 30 };
}

export function emptyEnergy(): EnergySummary {
  return { estimatedWh: 0, eligibleCompletedAttempts: 0, interruptedAttempts: 0,
    unsupportedAttempts: 0, unknownAttempts: 0, coverage: 'complete' };
}

export function foundationSummary(): SessionSummary {
  return {
    sessionId: null, observationStatus: 'paused', generationStatus: 'idle',
    session: emptyEnergy(), today: emptyEnergy(),
    // No active estimator exists in the scaffold. Do not suggest otherwise.
    activeProfileId: '', activeProfileVersion: '', demo: false,
  };
}
