import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { SessionSummary, SproutSettings } from '../contracts';
import { createChromeClient } from '../platform/chrome-client';
import { createMockClient } from '../platform/mock-client';
import { emptyEnergy } from '../platform/defaults';
import { DEFAULT_PET_PREFERENCES } from '../platform/pet-preferences';
import { EnergyView, statusText } from './EnergyView';
import { MethodView, SettingsView } from './SupportViews';
import { Pet } from './Pet';
import './popup.css';
import './energy.css';
import petStyles from './companion.css?inline';

const validationBuild = import.meta.env.MODE === 'adapter-validation';
const extension = typeof chrome !== 'undefined' && !!chrome.runtime?.id;
const client = extension ? createChromeClient() : createMockClient({ summary: {
  sessionId: 'demo', observationStatus: 'active', activeProfileId: 'demo-gpt4o-proxy', activeProfileVersion: '1',
  session: { ...emptyEnergy(), estimatedWh: .9, eligibleCompletedAttempts: 3, interruptedAttempts: 1, coverage: 'partial' },
  today: { ...emptyEnergy(), estimatedWh: 2.1, eligibleCompletedAttempts: 7, interruptedAttempts: 1, coverage: 'partial' },
} });

function Popup() {
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [settings, setSettings] = useState<SproutSettings | null>(null);
  const [view, setView] = useState('today');
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true); setError(false);
    try { const [next, preferences] = await Promise.all([client.getSummary(), client.getSettings()]); setSummary(next); setSettings(preferences); }
    catch { setError(true); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  const dark = settings?.theme === 'dark' || (settings?.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  return <main className="popup-root" data-theme={dark ? 'dark' : 'light'}>
    <style>{petStyles}</style>
    <header className="popup-header"><Pet preferences={DEFAULT_PET_PREFERENCES}/><div><h1>sprout {summary?.demo && <small>Demo</small>}</h1><p>A little awareness.</p></div></header>
    {validationBuild && <aside role="note"><strong>Developer adapter validation</strong>
      <p>Use the on-page Developer adapter check on ChatGPT to start or stop tab-only tests. No energy accounting is enabled by validation.</p>
      <a href="./adapter-check.html" target="_blank" rel="noreferrer">Open synthetic adapter fixture</a>
    </aside>}
    <p className="popup-status" role="status">{loading ? 'Loading your summary…' : error ? 'Connection unavailable' : summary ? statusText(summary) : 'Summary unavailable'}</p>
    {error && <div role="alert"><p>Couldn’t refresh Sprout. Previously loaded totals remain below.</p><button className="surface-action" onClick={() => void load()}>Try again</button></div>}
    <nav className="surface-nav" aria-label="Sprout views">{['today', 'session', 'settings', 'method'].map(item => <button key={item} aria-pressed={view === item} onClick={() => setView(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
    {view === 'today' && summary && <><EnergyView label={summary.demo ? 'Demo · Today' : 'Today'} energy={summary.today}/><aside className="education-card"><h2>Useful work matters</h2><p>The goal is deliberate use that helps you complete your task.</p></aside></>}
    {view === 'session' && summary && (summary.sessionId ? <EnergyView label={summary.demo ? 'Demo · This session' : 'This session'} energy={summary.session} trail/> : <p>No current session is available. Open ChatGPT to see Sprout in action.</p>)}
    {view === 'settings' && <SettingsView settings={settings}/>}
    {view === 'method' && <MethodView summary={summary}/>}
    <div className="surface-nav"><button disabled aria-describedby="pause-note">{settings?.enabled ? 'Pause observation' : 'Observation off'}</button><button onClick={() => void load()} disabled={loading}>Refresh totals</button></div>
    <p id="pause-note" className="popup-note">Pause and resume will be available when observation controls are connected.</p>
    <a className="open-chat" href="https://chatgpt.com/" target="_blank" rel="noreferrer">Open ChatGPT ↗</a>
    <footer className="popup-note">Energy figures are estimates. Your conversation content is not saved by Sprout.</footer>
  </main>;
}

if (new URLSearchParams(location.search).has('rehearsal')) {
  void import('../demo/Rehearsal');
} else createRoot(document.getElementById('root')!).render(<Popup/>);
