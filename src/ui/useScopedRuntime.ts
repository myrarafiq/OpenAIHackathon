import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlatformClient } from '../contracts';
import { READ_ONLY_CAPABILITIES } from '../contracts/ui-runtime';
import type { UICapabilities, UIScope, UISnapshot } from '../contracts/ui-runtime';

export function useRuntime(client: PlatformClient, scope: UIScope) {
  const [snapshot, setSnapshot] = useState<UISnapshot | null>(null);
  const [capabilities, setCapabilities] = useState<UICapabilities>(READ_ONLY_CAPABILITIES);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const generation = useRef(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    const current = ++generation.current;
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    setBusy(true); setError('');
    void (async () => {
      try {
        const caps = await client.getCapabilities?.() ?? READ_ONLY_CAPABILITIES;
        if (!alive) return;
        setCapabilities(caps);
        const next = caps.activeTabSession && client.getSnapshot
          ? await client.getSnapshot(scope)
          : await Promise.all([client.getSummary(), client.getSettings()]).then(([summary, settings]) => ({ summary, settings }));
        if (!alive) return;
        setSnapshot(next);
        if (caps.subscriptions && client.subscribeUI) {
          unsubscribe = client.subscribeUI(scope, value => {
            if (alive) { setSnapshot(value); setError(''); }
          }, () => { if (alive) setError('Live connection lost. Refresh to reconnect; saved totals remain visible.'); });
        }
      } catch { if (alive) setError('Could not connect to Sprout. Try again.'); }
      finally { if (alive) setBusy(false); }
    })();
    return () => { alive = false; ++generation.current; unsubscribe?.(); };
  }, [client, scope, revision]);
  async function toggleObservation() {
    if (busy || !snapshot || !capabilities.observationControl || !client.setObservation) return;
    const current = generation.current;
    setBusy(true); setError('');
    try {
      const next = await client.setObservation(!snapshot.settings.enabled, scope);
      if (current === generation.current) setSnapshot(next);
    } catch { if (current === generation.current) setError('Observation was not changed. Try again.'); }
    finally { if (current === generation.current) setBusy(false); }
  }
  return { snapshot, capabilities, error, busy, refresh, toggleObservation };
}
