import { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Companion, companionStyles } from '../ui/Companion';
import { createMockClient } from '../platform/mock-client';
import type { RehearsalAction, RehearsalReply, RehearsalRequest } from '../contracts/rehearsal';
import { emptyRehearsal, reduceRehearsal, rehearsalSummary } from '../background/rehearsal';

let localState = emptyRehearsal();
const extension = typeof chrome !== 'undefined' && !!chrome.runtime?.id;

function Rehearsal() {
  const [summary, setSummary] = useState(rehearsalSummary(localState));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const client = useMemo(() => createMockClient({ summary,
    settings: { enabled: true, onboardingCompleted: true } }), [summary]);
  async function act(action: RehearsalAction) {
    setBusy(true); setError('');
    try {
      if (extension) {
        const request: RehearsalRequest = { type: 'REHEARSAL', action, requestId: crypto.randomUUID() };
        const reply = await chrome.runtime.sendMessage(request) as RehearsalReply & { error?: string };
        if (!reply || reply.requestId !== request.requestId || reply.error || !reply.summary?.demo) throw new Error();
        setSummary(reply.summary);
      } else {
        localState = reduceRehearsal(localState, action);
        setSummary(rehearsalSummary(localState));
      }
    } catch { setError('Could not update the demo. Reload the extension and try again.'); }
    finally { setBusy(false); }
  }
  return <main style={{ fontFamily: 'system-ui', padding: 22, width: 380, color: '#243a2d', background: '#f7f7f0', minHeight: 440 }}>
    <h1>Sprout · Demo</h1>
    <p>{extension ? 'Background worker rehearsal' : 'Local reducer preview'} — simulated activity only.</p>
    <p>Start → complete → replay. One completed attempt stays at 0.3 Wh when replayed.</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {(['start', 'complete', 'replay', 'reset'] as const).map(action => <button key={action} disabled={busy} onClick={() => void act(action)}>{action}</button>)}
    </div>
    <p role="status">{summary.session.eligibleCompletedAttempts} completed · {summary.session.estimatedWh?.toFixed(1)} Wh · {summary.generationStatus}</p>
    {error && <p role="alert">{error}</p>}
    <p>Click the pixel pet to see the same summary in its panel. Demo records use separate session storage; observation remains off.</p>
    <style>{companionStyles()}</style><Companion client={client}/>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Rehearsal/>);
