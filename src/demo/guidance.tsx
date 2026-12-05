import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FIXTURE_NAMES, fixture } from './guidance-fixtures';
import type { FixtureName } from './guidance-fixtures';
import { createMockClient } from '../platform/mock-client';
import { GuidanceCard } from '../guidance/GuidanceCard';
import { EnergyView, statusText } from '../ui/EnergyView';
import { Companion, companionStyles } from '../ui/Companion';
import { useRuntime } from '../ui/useRuntime';
import '../ui/popup.css';
import '../ui/energy.css';

function Gallery() {
  const [name, setName] = useState<FixtureName>('Multiple exchanges');
  const [serial, setSerial] = useState(0);
  const [typing, setTyping] = useState(false);
  const client = useMemo(() => {
    const next = fixture(name, serial);
    const mock = createMockClient(next);
    if (name === 'Storage error') mock.getSnapshot = async () => { throw new Error('Simulated storage failure'); };
    return mock;
  }, [name, serial]);
  const { snapshot, error, refresh } = useRuntime(client, 'active-tab');
  async function advance(generating = false) {
    const current = await client.getSnapshot!('active-tab');
    if (!current.settings.enabled) return;
    const count = current.summary.session.eligibleCompletedAttempts + (generating ? 0 : 1);
    const now = Date.now();
    client.setDemoSnapshot({ ...current, summary: { ...current.summary, generationStatus: generating ? 'generating' : 'idle',
      session: { ...current.summary.session, eligibleCompletedAttempts: count, estimatedWh: count * .3 },
      today: { ...current.summary.today, eligibleCompletedAttempts: count, estimatedWh: count * .3 } },
      attempts: generating ? current.attempts : [...current.attempts ?? [], { attemptId: `demo-${now}`, sessionId: current.summary.sessionId!, tabSessionId: 'demo-tab',
        startedAt: now, completedAt: now, status: 'completed', workload: 'text', explicitRegeneration: name === 'Regeneration' }],
    });
  }
  return <main className="popup-root fixture-gallery" data-theme={name === 'Dark' ? 'dark' : 'light'} data-reduced-motion={name === 'Reduced motion' ? 'true' : undefined} style={{ width: '100%', maxWidth: 740, margin: 'auto', minHeight: '100vh' }}>
    <style>{companionStyles()}</style>
    <style>{'.fixture-gallery[data-reduced-motion="true"] *, .fixture-gallery[data-reduced-motion="true"] *::before, .fixture-gallery[data-reduced-motion="true"] *::after { animation: none !important; transition: none !important; }'}</style>
    <h1>Sprout · Demo fixtures</h1><p>Simulated data only. Choose a state, then complete an exchange to exercise guidance. New session resets only the demo session identity; shared tip preferences stay set.</p>
    <label>Preview state <select value={name} onChange={event => { setName(event.target.value as FixtureName); setSerial(value => value + 1); }}>{FIXTURE_NAMES.map(value => <option key={value}>{value}</option>)}</select></label>
    <div className="surface-nav"><button onClick={() => setSerial(value => value + 1)}>New demo session</button><button disabled={!snapshot?.settings.enabled || !!error} onClick={() => void advance(true)}>Start streaming</button><button disabled={!snapshot?.settings.enabled || !!error} onClick={() => void advance()}>Complete exchange</button></div>
    <label><input type="checkbox" checked={typing || name === 'Typing'} onChange={event => setTyping(event.target.checked)}/> Simulate typing</label>
    <label style={{ display: 'block' }}>Try typing here <textarea aria-label="Demo composer" placeholder="Local fixture only"/></label>
    {name === 'First use' && <aside><h2>Meet Sprout</h2><p>A small companion for more mindful AI use. Energy figures are estimates. Your prompts and answers are not saved by Sprout.</p><button onClick={() => { setName('Ready'); setSerial(value => value + 1); }}>Continue demo</button></aside>}
    {error && <div role="alert"><p>{error} (Simulated storage error.)</p><button onClick={refresh}>Retry simulated error</button></div>}
    {snapshot && name !== 'Storage error' && <><p role="status">{statusText(snapshot.summary)}</p><EnergyView label="Demo · This session" energy={snapshot.summary.session} attempts={snapshot.attempts} trail/><GuidanceCard key={`${name}-${serial}`} snapshot={snapshot} typing={typing || name === 'Typing'}/></>}
    <Companion key={`${name}-${serial}`} client={client}/>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Gallery/>);
