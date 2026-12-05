import { createChromeClient } from '../platform/chrome-client';
import { createChatGptAdapter } from './chatgpt';
import { mountAdapterValidation } from './validation-panel';

async function bootstrap() {
  if (document.getElementById('sprout-extension-root')) return;
  const client = createChromeClient();
  const settings = await client.getSettings();
  const host = document.createElement('div');
  host.id = 'sprout-extension-root';
  const shadow = host.attachShadow({ mode: 'open' });
  // Empty host reserves an isolated mount point for Builder B, with no layout
  // footprint or controls covering ChatGPT.
  document.body.append(host);
  if (import.meta.env.MODE === 'adapter-validation') {
    mountAdapterValidation(shadow);
    return;
  }
  host.dataset.sproutObservation = 'paused';
  host.dataset.sproutTextProfile = 'unvalidated';
  const adapter = createChatGptAdapter({
    onState: state => {
      host.dataset.sproutObservation = state.status;
      if (state.reason) host.dataset.sproutCoverage = state.reason;
    },
    onCoverageGap: reason => { host.dataset.sproutCoverage = reason; },
    onEvent: event => {
      // Temporary metadata-only inspection seam. No event IDs, DOM IDs, page
      // strings, prompts or answers are exposed. ACTIVITY_EVENT transport and
      // authoritative accounting are the next integration increment.
      host.dataset.sproutLastEvent = event.kind;
    },
  });
  // Both checks are required: installing/reloading never constitutes consent.
  // Current background defaults leave this off. Settings updates and retry UI
  // will be wired through the platform client in the accounting increment.
  adapter.setEnabled(settings.enabled && settings.onboardingCompleted);
}

void bootstrap().catch(() => {
  // No page content or error objects in diagnostics.
  if (import.meta.env.DEV) console.warn('Sprout bootstrap unavailable; reload the extension.');
});
