import { useEffect, useState } from 'react';
import type { PlatformClient, SessionSummary, SproutSettings } from '../contracts';
import { parsePet } from '../contracts/preferences';
export function useRuntime(client: PlatformClient) {
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [settings, setSettings] = useState<SproutSettings | null>(null);
  const [preferences, setPreferences] = useState(() => parsePet(null));
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [attempts,setAttempts] = useState<import('../contracts').StoredAttempt[]|undefined>();
  const [connection, reconnect] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    const failed = () => {
      if (!active) return;
      setError(true); setLoading(false);
      setSummary(current => current ? { ...current, observationStatus: 'unavailable' } : current);
    };
    if (client.subscribe) {
      const unsubscribe = client.subscribe(snapshot => {
        if (!active) return;
        setSummary(snapshot.summary); setSettings(snapshot.settings); setPreferences(snapshot.petPreferences);
        setAttempts(snapshot.attempts);
        setError(false); setLoading(false);
      }, failed);
      return () => { active = false; unsubscribe(); };
    }
    void Promise.all([client.getSummary(),client.getSettings(),client.getPetPreferences?.() ?? parsePet(null)]).then(([next,prefs,pet]) => {
      if (active) { setSummary(next);setSettings(prefs);setPreferences(pet);setError(false);setLoading(false); }
    }, failed);
    return () => { active = false; };
  }, [client,connection]);
  return { summary, settings, preferences, setPreferences, attempts, error, loading, refresh: () => reconnect(n => n+1) };
}
