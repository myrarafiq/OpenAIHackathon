import { createActivityDelivery, sendActivityEvent } from '../platform/activity-client';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { createChromeClient } from '../platform/chrome-client';
import { Companion, companionStyles } from '../ui/Companion';
import { createChatGptAdapter } from './chatgpt';
import { mountAdapterValidation } from './validation-panel';
import { bindAdapterSettings } from './runtime-binding';
import { defaultSettings } from '../platform/defaults';
import { mountLiveChromeDemo } from '../demo/LiveChromeDemo';

async function bootstrap() {
  if (document.getElementById('sprout-extension-root')) return;
  // Subscriptions deliver the committed initial settings; mount UI even if the
  // worker is unavailable so its connection error and retry remain accessible.
  const host = document.createElement('div');
  host.id = 'sprout-extension-root';
  const shadow = host.attachShadow({ mode: 'open' });
  document.body.append(host);
  if(import.meta.env.MODE==='chrome-demo') {mountLiveChromeDemo(shadow);return;}
  // Validation is an explicitly started, isolated diagnostic surface. Normal
  // builds mount the companion and retain the production consent gate below.
  if (import.meta.env.MODE === 'adapter-validation') {
    mountAdapterValidation(shadow);
    return;
  }
  const client=createChromeClient();
  const settings=defaultSettings();
  const styles = document.createElement('style');
  styles.textContent = companionStyles();
  shadow.append(styles);
  const mount = document.createElement('div');
  shadow.append(mount);
  createRoot(mount).render(createElement(Companion, { client }));
  host.dataset.sproutObservation = 'paused';
  host.dataset.sproutTextProfile = 'unvalidated';
  let deliveryFailed = false;
  const deliver = createActivityDelivery(sendActivityEvent, () => {
    deliveryFailed = true;
    adapter.setEnabled(false);
    host.dataset.sproutObservation = 'unavailable';
    host.dataset.sproutCoverage = 'activity-delivery-failed';
    const notice = document.createElement('p');
    notice.setAttribute('role', 'alert');
    notice.style.cssText = 'position:fixed;top:16px;right:16px;z-index:2147483001;max-width:280px;padding:12px;border:1px solid #dde3d6;border-radius:12px;background:#f7f7f0;color:#243a2d;font:13px/1.5 system-ui;';
    notice.textContent = 'Posie paused: activity could not be saved. Reload this page to retry. Previous data is retained.';
    shadow.append(notice);
  });
  const adapter = createChatGptAdapter({
    onState: state => {
      host.dataset.sproutObservation = state.status;
      if (state.reason) host.dataset.sproutCoverage = state.reason;
    },
    onCoverageGap: reason => { host.dataset.sproutCoverage = reason; },
    onEvent: event => {
      host.dataset.sproutLastEvent = event.kind;
      void deliver(event);
    },
  });
  // Both checks are required: installing/reloading never constitutes consent.
  // Snapshot updates apply changes in every tab; loss of the runtime port
  // interrupts observation immediately and reconnection rebaselines.
  bindAdapterSettings(client, { ...adapter, setEnabled: enabled => adapter.setEnabled(enabled && !deliveryFailed) }, settings, () => {
    host.dataset.sproutObservation = 'unavailable';
    host.dataset.sproutCoverage = 'runtime-disconnected';
  });

}

void bootstrap().catch(() => {
  // No page content or error objects in diagnostics.
  if (import.meta.env.DEV) console.warn('Posie bootstrap unavailable; reload the extension.');
});
