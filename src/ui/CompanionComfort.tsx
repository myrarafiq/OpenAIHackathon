import { useState } from 'react';
import type { PetPatch, PetPreferences, PlatformClient } from '../contracts';
import { DEFAULT_PET_PREFERENCES } from '../contracts/preferences';

export function CompanionComfort({ client, preferences }: { client?: PlatformClient; preferences?: PetPreferences }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  async function save(patch: PetPatch, message: string) {
    if (!client?.updatePetPreferences || busy) return;
    setBusy(true); setError(''); setStatus('');
    try { await client.updatePetPreferences(patch); setStatus(message); }
    catch { setError('Could not save companion preferences. Try again.'); }
    finally { setBusy(false); }
  }
  return <fieldset className="comfort-controls" disabled={busy || !preferences || !client?.updatePetPreferences}>
    <legend>Companion comfort</legend>
    <label><input type="checkbox" checked={preferences?.quietMode ?? false}
      onChange={event => { if (event.isTrusted) void save({ quietMode: event.target.checked }, 'Companion display updated.'); }}/>
      Quiet mode</label>
    <p>Keep Posie still and hide the floating energy badge. Your totals stay available in the panel.</p>
    <button className="surface-action" onClick={event => {
      if (event.isTrusted) void save({ position: { ...DEFAULT_PET_PREFERENCES.position } }, 'Posie is back in her default position.');
    }}>Bring Posie back</button>
    <p>Return Posie to her default position without changing her name, appearance, or your activity.</p>
    {busy && <p role="status">Saving companion preferences…</p>}
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
  </fieldset>;
}
