import { ExportReport } from './ExportReport';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useRuntime } from './useRuntime';
import { ObservationControl } from './RuntimeControls';
import {createChromeDemoClient} from '../demo/chrome-demo-client';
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

const presentationBuild=import.meta.env.MODE==='chrome-demo';
const validationBuild = import.meta.env.MODE === 'adapter-validation';
const extension = typeof chrome !== 'undefined' && !!chrome.runtime?.id;
const client = import.meta.env.MODE==='chrome-demo' ? createChromeDemoClient() : extension ? createChromeClient() : createMockClient({ summary: {
  sessionId: 'demo', observationStatus: 'active', activeProfileId: 'demo-gpt4o-proxy', activeProfileVersion: '1',
  session: { ...emptyEnergy(), estimatedWh: .9, eligibleCompletedAttempts: 3, interruptedAttempts: 1, coverage: 'partial' },
  today: { ...emptyEnergy(), estimatedWh: 2.1, eligibleCompletedAttempts: 7, interruptedAttempts: 1, coverage: 'partial' },
} });

function Popup() {
  const { summary, settings, preferences, attempts, error, loading, refresh } = useRuntime(client);
  const [view,setView] = useState('today');
  const dark = settings?.theme === 'dark' || (settings?.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  return <main className="popup-root" data-theme={dark ? 'dark' : 'light'}>
    <style>{petStyles}</style>
    <header className="popup-header"><Pet preferences={preferences}/><div><h1>posie {summary?.demo && !presentationBuild && <small>Demo</small>}</h1><p>A little awareness.</p></div></header>
    {validationBuild && <aside role="note"><strong>Developer adapter validation</strong>
      <p>Use the on-page Developer adapter check on ChatGPT to start or stop tab-only tests. No energy accounting is enabled by validation.</p>
      <a href="./adapter-check.html" target="_blank" rel="noreferrer">Open synthetic adapter fixture</a>
    </aside>}
    <p className="popup-status" role="status">{loading ? 'Loading your summary…' : error ? 'Connection unavailable' : summary ? statusText(summary) : 'Summary unavailable'}</p>
    {error && <div role="alert"><p>Couldn’t refresh Posie. Previously loaded totals remain below.</p><button className="surface-action" onClick={() => refresh()}>Try again</button></div>}
    <nav className="surface-nav" aria-label="Posie views">{['today', 'session', 'settings', 'method'].map(item => <button key={item} aria-pressed={view === item} onClick={() => setView(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
    {view === 'today' && summary && <><EnergyView sendPreview={presentationBuild} label={summary.demo && !presentationBuild ? 'Demo · Today' : 'Today'} energy={summary.today}/><aside className="education-card"><h2>Useful work matters</h2><p>The goal is deliberate use that helps you complete your task.</p></aside></>}
    {view === 'session' && summary && (summary.sessionId ? <EnergyView sendPreview={presentationBuild} label={summary.demo && !presentationBuild ? 'Demo · This session' : 'This session'} energy={summary.session} attempts={attempts} trail/> : <p>No current session is available. Open ChatGPT to see Posie in action.</p>)}
    {view === 'settings' && <SettingsView settings={settings} client={client} preferences={preferences}/>}
    {view === 'method' && <MethodView summary={summary}/>}
    <div className="surface-nav"><ObservationControl client={client} settings={settings} demo={summary?.demo && !presentationBuild} onSetup={()=>setView('settings')}/><button onClick={() => refresh()} disabled={loading}>Refresh totals</button></div>
    <p id="pause-note" className="popup-note">Observation preferences update across tabs. Live accounting is not connected yet.</p>
    <ExportReport summary={summary} attempts={attempts} presentation={presentationBuild} disabled={loading || !!error}/>
    <a className="open-chat" href="https://chatgpt.com/" target="_blank" rel="noreferrer">Open ChatGPT ↗</a>
    <footer className="popup-note">Energy figures are estimates. Your conversation content is not saved by Posie.</footer>
  </main>;
}

if (new URLSearchParams(location.search).has('rehearsal')) {
  void import('../demo/Rehearsal');
} else createRoot(document.getElementById('root')!).render(<Popup/>);
