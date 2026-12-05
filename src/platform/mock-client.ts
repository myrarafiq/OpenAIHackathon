import type { PlatformClient, SessionSummary, SproutSettings } from '../contracts';
import { defaultSettings, foundationSummary } from './defaults';

// Read-only fixtures, never Chrome storage. UI code depends on PlatformClient
// and can swap this for createChromeClient without importing Chrome globals.
export function createMockClient(overrides: {
  summary?: Partial<SessionSummary>;
  settings?: Partial<SproutSettings>;
} = {}): PlatformClient {
  const summary: SessionSummary = { ...foundationSummary(), ...overrides.summary, demo: true };
  const settings = { ...defaultSettings(), ...overrides.settings };
  return {
    getSummary: async () => structuredClone(summary),
    getSettings: async () => structuredClone(settings),
  };
}
