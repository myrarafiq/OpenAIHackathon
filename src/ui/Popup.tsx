import { GuidanceCard } from '../guidance/GuidanceCard';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createChromeClient } from '../platform/chrome-client';
import { createMockClient } from '../platform/mock-client';
import { emptyEnergy } from '../platform/defaults';
import { DEFAULT_PET_PREFERENCES } from '../platform/pet-preferences';
import { useRuntime } from './useRuntime';
import { EnergyView, statusText } from './EnergyView';
import { MethodView, SettingsView } from './SupportViews';
import { Pet } from './Pet';
import './popup.css';
import './energy.css';
import petStyles from './companion.css?inline';

const validationBuild = import.meta.env.MODE === 'adapter-validation';
const extension = typeof chrome !== 'undefined' && !!chrome.runtime?.id;
const demoClient = createMockClient({ settings: { enabled: true, onboardingCompleted: true }, summary: {
  sessionId: 'demo', observationStatus: 'active', activeProfileId: 'demo-gpt4o-proxy', activeProfileVersion: '1',
  session: { ...emptyEnergy(), estimatedWh: .9, eligibleCompletedAttempts: 3, interruptedAttempts: 1, coverage: 'partial' },
  today: { ...emptyEnergy(), estimatedWh: 2.1, eligibleCompletedAttempts: 7, interruptedAttempts: 1, coverage: 'partial' },
} });
const client = extension ? createChromeClient() : demoClient;
async function simulateDemo() {
  const current = await demoClient.getSnapshot!('active-tab');
  const now = Date.now();
  demoClient.setDemoSnapshot({ ...current, summary: { ...current.summary, sessionId: 'demo-other-chat', session: { ...emptyEnergy(), eligibleCompletedAttempts: 1, estimatedWh: .3 } }, attempts: [{ attemptId: String(now), sessionId: 'demo-other-chat', tabSessionId: 'demo-tab', startedAt: now, completedAt: now, status: 'completed', workload: 'text', explicitRegeneration: true, estimatedWh: .3 }] });
}

function Popup() {
  const { snapshot, capabilities, error, busy: loading, refresh, toggleObservation } = useRuntime(client, 'active-tab');
  const summary = snapshot?.summary ?? null;
  const settings = snapshot?.settings ?? null;
  const [view, setView] = useState('today');
  const dark = settings?.theme === 'dark' || (settings?.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  return <main className="popup-root" data-theme={dark ? 'dark' : 'light'}>
    <style>{petStyles}</style>
    <header className="popup-header"><Pet preferences={DEFAULT_PET_PREFERENCES}/><div><h1>sprout {summary?.demo && <small>Demo</small>}</h1><p>A little awareness.</p></div></header>
    {validationBuild && <aside role="note"><strong>Developer adapter validation</strong>
      <p>Use the on-page Developer adapter check on ChatGPT to start or stop tab-only tests. No energy accounting is enabled by validation.</p>
      <a href="./adapter-check.html" target="_blank" rel="noreferrer">Open synthetic adapter fixture</a>
    </aside>}
    <p className="popup-status" role="status">{loading ? 'Loading your summary…' : error ? 'Connection unavailable' : summary ? statusText(summary) : 'Summary unavailable'}</p>
    {error && <div role="alert"><p>{error}</p><button className="surface-action" onClick={() => refresh()}>Try again</button></div>}
    <nav className="surface-nav" aria-label="Sprout views">{['today', 'session', 'settings', 'method'].map(item => <button key={item} aria-pressed={view === item} onClick={() => setView(item)}>{item[0].toUpperCase() + item.slice(1)}</button>)}</nav>
    {view === 'today' && summary && <><EnergyView label={summary.demo ? 'Demo · Today' : 'Today'} energy={summary.today}/><aside className="education-card"><h2>Useful work matters</h2><p>The goal is deliberate use that helps you complete your task.</p></aside></>}
    {view === 'session' && summary && (summary.sessionId ? <EnergyView label={summary.demo ? 'Demo · This session' : 'This session'} energy={summary.session} attempts={snapshot?.attempts} trail/> : <p>No current session is available. Open ChatGPT to see Sprout in action.</p>)}
      {snapshot && <GuidanceCard snapshot={snapshot} visible={view === 'today' || view === 'session'}/>}
    {view === 'settings' && <SettingsView settings={settings}/>}
    {view === 'method' && <MethodView summary={summary}/>}
    <div className="surface-nav"><button disabled={loading || !capabilities.observationControl || !settings?.onboardingCompleted} onClick={() => void toggleObservation()} aria-describedby="pause-note">{settings?.enabled ? 'Pause observation' : 'Resume observation'}</button><button onClick={() => refresh()} disabled={loading}>Refresh totals</button></div>
    <p id="pause-note" className="popup-note">{!capabilities.observationControl ? 'Pause and resume await the background API.' : !settings?.onboardingCompleted ? 'Complete onboarding before enabling observation.' : summary?.demo ? 'Demo controls change only this preview.' : 'Observation controls apply across supported tabs.'}</p>
    {!capabilities.activeTabSession && <p className="popup-note">Active-tab session lookup is not available in this runtime.</p>}
    {!extension && <div className="surface-nav"><button onClick={() => void simulateDemo()}>Switch demo chat (regeneration)</button></div>}
    <a className="open-chat" href="https://chatgpt.com/" target="_blank" rel="noreferrer">Open ChatGPT ↗</a>
    <footer className="popup-note">Energy figures are estimates. Your conversation content is not saved by Sprout.</footer>
  </main>;
}

if (new URLSearchParams(location.search).has('rehearsal')) {
  void import('../demo/Rehearsal');
} else createRoot(document.getElementById('root')!).render(<Popup/>);
