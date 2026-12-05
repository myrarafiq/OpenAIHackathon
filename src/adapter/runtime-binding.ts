import type { PlatformClient, SproutSettings } from '../contracts';
import type { PageAdapter } from './types';
/** Connection loss pauses immediately. Reconnect starts from a new baseline. */
export function bindAdapterSettings(client: PlatformClient, adapter: PageAdapter, initial: SproutSettings, unavailable: () => void) {
  // A GET_SETTINGS reply may already be stale when the port connects. Wait for
  // the port's initial committed snapshot before enabling a subscribed client.
  adapter.setEnabled(!client.subscribe && initial.enabled && initial.onboardingCompleted);
  return client.subscribe?.(snapshot => adapter.setEnabled(snapshot.settings.enabled && snapshot.settings.onboardingCompleted), () => {
    adapter.setEnabled(false); unavailable();
  }) ?? (() => {});
}
