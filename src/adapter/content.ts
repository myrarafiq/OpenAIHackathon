import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { createChromeClient } from '../platform/chrome-client';
import { Companion, companionStyles } from '../ui/Companion';

// Bootstrap only. No ChatGPT selectors, DOM observation or activity recording
// until the adapter has an explicit baseline and validated completion signals.
async function bootstrap() {
  if (document.getElementById('sprout-extension-root')) return;
  const client = createChromeClient();
  await client.getSettings();
  const host = document.createElement('div');
  host.id = 'sprout-extension-root';
  const shadow = host.attachShadow({ mode: 'open' });
  const styles = document.createElement('style');
  styles.textContent = companionStyles();
  shadow.append(styles);
  const mount = document.createElement('div');
  shadow.append(mount);
  document.body.append(host);
  createRoot(mount).render(createElement(Companion, { client }));
}

void bootstrap().catch(() => {
  // No page content or error objects in diagnostics.
  if (import.meta.env.DEV) console.warn('Sprout bootstrap unavailable; reload the extension.');
});
