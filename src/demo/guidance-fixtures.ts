import { emptyEnergy, defaultSettings } from '../platform/defaults';
import type { UISnapshot } from '../contracts/ui-runtime';
export const FIXTURE_NAMES = ['First use', 'Ready', 'Generating', 'One exchange', 'Multiple exchanges', 'Regeneration', 'Interrupted', 'Unsupported only', 'Mixed activity', 'Paused', 'Adapter unavailable', 'Storage error', 'Long history', 'Light', 'Dark', 'Reduced motion', 'Typing'] as const;
export type FixtureName = typeof FIXTURE_NAMES[number];
export function fixture(name: FixtureName, serial = 0): UISnapshot {
  const count = name === 'Ready' || name === 'First use' || name === 'Unsupported only' ? 0 : name === 'One exchange' ? 1 : name === 'Long history' ? 1000 : 3;
  const unsupported = name === 'Unsupported only' || name === 'Mixed activity' ? 1 : 0;
  const interrupted = name === 'Interrupted' ? 1 : 0;
  const energy = { ...emptyEnergy(), estimatedWh: name === 'Unsupported only' ? null : count * .3, eligibleCompletedAttempts: count,
    interruptedAttempts: interrupted, unsupportedAttempts: unsupported, coverage: unsupported || interrupted ? 'partial' as const : 'complete' as const };
  const sessionId = `fixture-${name.replaceAll(' ', '-')}-${serial}`;
  const now = Date.now();
  const snapshot: UISnapshot = { summary: {
    sessionId, observationStatus: name === 'Paused' || name === 'First use' ? 'paused' : name === 'Adapter unavailable' ? 'unavailable' : name === 'Unsupported only' ? 'unsupported' : 'active',
    generationStatus: name === 'Generating' ? 'generating' : 'idle', session: energy, today: { ...energy },
    activeProfileId: 'demo-gpt4o-proxy', activeProfileVersion: '1', demo: true,
  }, settings: { ...defaultSettings(), enabled: name !== 'First use' && name !== 'Paused', onboardingCompleted: name !== 'First use', theme: name === 'Dark' ? 'dark' : 'light' },
  attempts: Array.from({ length: count }, (_, index) => ({ attemptId: `${sessionId}-${index}`, sessionId, tabSessionId: 'demo-tab',
    startedAt: now - (count - index) * 1000, completedAt: now - (count - index) * 1000 + 500,
    status: 'completed' as const, workload: 'text' as const, explicitRegeneration: name === 'Regeneration' && index > 0 })),
  };
  if (unsupported || interrupted) snapshot.attempts!.push({ attemptId: `${sessionId}-excluded`, sessionId, tabSessionId: 'demo-tab',
    startedAt: now, completedAt: interrupted ? undefined : now, status: interrupted ? 'interrupted' : 'completed',
    workload: unsupported ? 'unsupported' : 'text', explicitRegeneration: false });
  return snapshot;
}

