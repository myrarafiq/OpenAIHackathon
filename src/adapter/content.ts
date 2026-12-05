import { createChromeClient } from '../platform/chrome-client';

// Bootstrap only. No ChatGPT selectors, DOM observation or activity recording
// until the adapter has an explicit baseline and validated completion signals.
async function bootstrap() {
  if (document.getElementById('sprout-extension-root')) return;
  const client = createChromeClient();
  await client.getSettings();
  const host = document.createElement('div');
  host.id = 'sprout-extension-root';
  host.attachShadow({ mode: 'open' });
  // Empty host reserves an isolated mount point for Builder B, with no layout
  // footprint or controls covering ChatGPT. Observation is disabled.
  document.body.append(host);
}

void bootstrap().catch(() => {
  // No page content or error objects in diagnostics.
  if (import.meta.env.DEV) console.warn('Sprout bootstrap unavailable; reload the extension.');
});
