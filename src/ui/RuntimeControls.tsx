import { useState } from 'react';
import type { PlatformClient, SettingsPatch, SproutSettings } from '../contracts';

export function ObservationControl({client,settings,onSetup,demo=false}: {client:PlatformClient;settings:SproutSettings|null;onSetup:()=>void;demo?:boolean}) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function toggle() {
    if (!settings?.onboardingCompleted) { onSetup(); return; }
    setBusy(true);setError('');
    try { await client.updateSettings?.({enabled:!settings.enabled}); }
    catch { setError('Could not change observation. Try again.'); }
    finally { setBusy(false); }
  }
  return <><button className="surface-action" disabled={busy || !settings || !client.updateSettings} onClick={event => { if(event.isTrusted) void toggle(); }}>
    {!settings?.onboardingCompleted ? 'Set up observation' : demo ? settings.enabled ? 'Pause demo' : 'Resume demo' : settings.enabled ? 'Pause observation' : 'Resume observation'}
  </button>{error && <p role="alert">{error}</p>}</>;
}

export function RuntimeSettings({settings,client}: {settings:SproutSettings|null;client?:PlatformClient}) {
  const [step,setStep] = useState(1);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [confirm,setConfirm] = useState<'clear'|'reset'|null>(null);
  async function run(action:()=>Promise<unknown>) {
    setBusy(true);setError('');
    try { await action();setConfirm(null); }
    catch { setError('Could not save this change. Try again.'); }
    finally { setBusy(false); }
  }
  const patch = (value:SettingsPatch) => run(() => client!.updateSettings!(value));
  if (!settings) return <p>Settings unavailable. Refresh or retry the connection.</p>;
  if (!client?.updateSettings) return <p>Settings are read only in this preview.</p>;
  return <fieldset disabled={busy} style={{border:0,padding:0,minWidth:0}}>
    {!settings.onboardingCompleted && <section aria-label="Observation setup">
      {step === 1 ? <><h3>Meet Sprout</h3><p>A little awareness for every big idea. Sprout helps you understand supported chat activity while you do useful work.</p>
        <button onClick={()=>setStep(2)}>Continue setup</button></> : <><h3>A quick note about the numbers</h3>
        <p>Sprout estimates electricity; it cannot measure OpenAI’s actual electricity use. Your prompts and answers are not saved by Sprout. Normal use is local.</p>
        <p>Live accounting is not connected in this build. Enabling the observation preference does not make a numeric estimate available.</p>
        <button onClick={event=>{if(event.isTrusted)void patch({enabled:true,onboardingCompleted:true});}}>Enable Sprout</button>
        <button onClick={event=>{if(event.isTrusted)void patch({enabled:false,onboardingCompleted:true});}}>Not now</button></>}
    </section>}
    <p>Observation preference: <strong>{settings.enabled ? 'Enabled' : 'Off'}</strong>. Live accounting remains unavailable.</p>
    {settings.onboardingCompleted && <button onClick={event=>{if(event.isTrusted)void patch({enabled:!settings.enabled});}}>{settings.enabled?'Pause observation':'Resume observation'}</button>}
    <p><label><input type="checkbox" checked={settings.tipsEnabled} onChange={e=>{if(e.isTrusted)void patch({tipsEnabled:e.target.checked});}}/> Optional tips</label></p>
    <p><label htmlFor="sprout-settings-theme">Theme</label> <select id="sprout-settings-theme" value={settings.theme} onChange={e=>void patch({theme:e.target.value as SproutSettings['theme']})}>
      <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
    </select></p>
    <p>Retention: 30 days. Guidance rules and production activity storage are separate unfinished work.</p>
    <button disabled={!client.clearLocalData} onClick={()=>setConfirm('clear')}>Delete local activity</button>
    <button disabled={!client.resetExtension} onClick={()=>setConfirm('reset')}>Reset Sprout</button>
    {confirm && <div role="group" aria-label="Confirm data deletion"><p>{confirm==='clear'
      ? 'Delete local activity and tip history? Your settings and pet appearance will stay.'
      : 'Reset activity, tip history, settings and pet appearance? Observation will turn off.'}</p>
      <button onClick={event=>{if(event.isTrusted)void run(()=>confirm==='clear'?client.clearLocalData!():client.resetExtension!());}}>Confirm {confirm==='clear'?'deletion':'reset'}</button>
      <button onClick={()=>setConfirm(null)}>Cancel</button></div>}
    {busy && <p role="status">Saving…</p>}{error && <p role="alert">{error}</p>}
  </fieldset>;
}
