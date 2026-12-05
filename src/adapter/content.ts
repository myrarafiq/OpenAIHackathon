import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { createChromeClient } from '../platform/chrome-client';
import { Companion, companionStyles } from '../ui/Companion';
import { createChatGptAdapter } from './chatgpt';
import { mountAdapterValidation } from './validation-panel';

async function bootstrap() {
  if (document.getElementById('sprout-extension-root')) return;
  const client = createChromeClient();
  const settings = await client.getSettings();
  const host = document.createElement('div');
  host.id = 'sprout-extension-root';
  const shadow = host.attachShadow({ mode: 'open' });
document.body.append(host);
  // Validation is an explicitly started, isolated diagnostic surface. Normal
  // builds mount the companion and retain the production consent gate below.
  if (import.meta.env.MODE === 'adapter-validation') {
    mountAdapterValidation(shadow);
    return;
  }
  const styles = document.createElement('style');
  styles.textContent = companionStyles();
  shadow.append(styles);
  const mount = document.createElement('div');
  shadow.append(mount);
  createRoot(mount).render(createElement(Companion, { client }));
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
