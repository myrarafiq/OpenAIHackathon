import { useEffect, useRef, useState } from 'react';
import type { UISnapshot } from '../contracts/ui-runtime';
import { EDUCATION, TIPS } from './engine';
import type { GuidanceState, TipId } from './engine';
import { guidanceClient } from './storage';

function useTyping() {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let composing = false;
    const activity = (event: Event) => {
      const target = event.composedPath()[0];
      if (!(target instanceof HTMLElement) || !target.closest('textarea,input,[contenteditable="true"]')) return;
      setTyping(true); clearTimeout(timer);
      timer = setTimeout(() => { if (!composing) setTyping(false); }, 1800);
    };
    const start = (event: Event) => { composing = true; activity(event); };
    const end = (event: Event) => { composing = false; activity(event); };
    document.addEventListener('input', activity); document.addEventListener('keydown', activity);
    document.addEventListener('compositionstart', start); document.addEventListener('compositionend', end);
    return () => {
      clearTimeout(timer); document.removeEventListener('input', activity); document.removeEventListener('keydown', activity);
      document.removeEventListener('compositionstart', start); document.removeEventListener('compositionend', end);
    };
  }, []);
  return typing;
}

export function GuidanceCard({ snapshot, visible = true, typing: fixtureTyping = false }: { snapshot: UISnapshot; visible?: boolean; typing?: boolean }) {
  const client = guidanceClient(snapshot.summary.demo);
  const [state, setState] = useState<GuidanceState | null>(null);
  const [tip, setTip] = useState<TipId | null>(null);
  const [error, setError] = useState('');
  const [education, setEducation] = useState(0);
  const typing = useTyping() || fixtureTyping;
  const previous = useRef<{ sessionId: string | null; completed: number } | null>(null);
  const pending = useRef(false);
  const claiming = useRef(false);
  const sessionId = snapshot.summary.sessionId;
  const completed = snapshot.summary.session.eligibleCompletedAttempts;
  const streaming = snapshot.summary.generationStatus === 'generating';
  const regenerations = snapshot.attempts?.filter(attempt => attempt.sessionId === sessionId && attempt.explicitRegeneration && attempt.status === 'completed').length ?? 0;
  useEffect(() => {
    let active = true;
    const read = () => { void client.act({ kind: 'read' }).then(result => { if (active) setState(result.state); }).catch(() => { if (active) setError('Tips are unavailable. Try again later.'); }); };
    read(); const off = client.subscribe(read);
    return () => { active = false; off(); };
  }, [client]);
  useEffect(() => {
    if (!previous.current || previous.current.sessionId !== sessionId) {
      pending.current = false; setTip(null);
    } else if (completed > previous.current.completed) pending.current = true;
    previous.current = { sessionId, completed };
    if (!pending.current || !sessionId || !state?.enabled || !snapshot.settings.tipsEnabled || !visible || typing || streaming
      || snapshot.summary.observationStatus !== 'active' || claiming.current) return;
    const requestedSession = sessionId;
    claiming.current = true;
    void client.act({ kind: 'claim', evidence: { sessionId, completed, regenerations, afterCompletion: true, typing, streaming } }).then(result => {
      if (previous.current?.sessionId !== requestedSession) return;
      pending.current = false; setState(result.state); if (result.claimed) setTip(result.claimed);
    }).catch(() => { pending.current = false; setError('Could not save tip history. No suggestion was shown.'); })
      .finally(() => { claiming.current = false; });
  }, [client, sessionId, completed, regenerations, state?.enabled, snapshot.settings.tipsEnabled, snapshot.summary.observationStatus, typing, streaming, visible]);
  const record = sessionId ? state?.sessions[sessionId] : undefined;
  const show = visible && !typing && !streaming && snapshot.summary.observationStatus === 'active' && state?.enabled && snapshot.settings.tipsEnabled && tip && !record?.dismissed;
  async function disable(enabled: boolean) {
    try { const result = await client.act({ kind: 'enabled', enabled }); setState(result.state); if (!enabled) { pending.current = false; setTip(null); } }
    catch { setError('Could not save the tip preference. Try again.'); }
  }
  async function dismiss() {
    if (!sessionId) return;
    setTip(null);
    try { const result = await client.act({ kind: 'dismiss', sessionId }); setState(result.state); }
    catch { setError('Could not save dismissal. This suggestion stays hidden here.'); }
  }
  return <section className="guidance-area" aria-label="Sprout guidance" hidden={!visible}>
    {show && <aside className="guidance-tip"><h3>{TIPS[tip].title}</h3><p>{TIPS[tip].body}</p><div className="surface-nav"><button onClick={() => void dismiss()}>Got it</button><button onClick={() => void disable(false)}>Hide tips</button></div></aside>}
    {error && <p role="status">{error}</p>}
    <details><summary>Ideas &amp; tip preferences</summary>
      <label><input type="checkbox" checked={state?.enabled ?? false} disabled={!state} onChange={event => void disable(event.target.checked)}/> Show occasional suggestions</label>
      {!snapshot.settings.tipsEnabled && <p>Tips are also disabled in your Sprout settings.</p>}
      <article><h3>{EDUCATION[education].title}</h3><p>{EDUCATION[education].body}</p><button className="surface-action" onClick={() => setEducation(value => (value + 1) % EDUCATION.length)}>Another idea</button></article>
    </details>
  </section>;
}
