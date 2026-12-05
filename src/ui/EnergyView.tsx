import type { EnergySummary, SessionSummary, StoredAttempt } from '../contracts';

export const formatNumber = (value: number) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(value);
export const energyText = (value: number | null) => value === null ? '—' : formatNumber(value);
export function ledComparison(wh: number | null) {
  if (wh === null) return 'No numeric estimate available';
  const minutes = wh / 10 * 60;
  return minutes > 0 && minutes < 1
    ? `About ${formatNumber(minutes * 60)} seconds of a 10 W LED`
    : `About ${formatNumber(minutes)} minutes of a 10 W LED`;
}
export function statusText(summary: SessionSummary) {
  if (summary.observationStatus === 'paused') return 'Observation paused';
  if (summary.observationStatus === 'unavailable') return 'Can’t observe this chat';
  if (summary.observationStatus === 'unsupported') return 'Unsupported activity';
  return summary.generationStatus === 'generating' ? 'Thinking along…' : 'Ready when you are';
}
export function Coverage({ energy }: { energy: EnergySummary }) {
  const notes = [
    energy.interruptedAttempts ? `${energy.interruptedAttempts} interrupted response${energy.interruptedAttempts === 1 ? ' is' : 's are'} excluded.` : '',
    energy.unsupportedAttempts ? `${energy.unsupportedAttempts} unsupported attempt${energy.unsupportedAttempts === 1 ? ' is' : 's are'} excluded.` : '',
    energy.unknownAttempts ? `${energy.unknownAttempts} unclassified attempt${energy.unknownAttempts === 1 ? ' is' : 's are'} excluded.` : '',
  ].filter(Boolean);
  if (!notes.length && energy.coverage === 'complete') return null;
  return <p className="energy-coverage">{notes.join(' ') || 'Coverage is incomplete. Some activity is not included.'}</p>;
}
export function EnergyView({ energy, label, trail = false, attempts, sendPreview = false }: { energy: EnergySummary; label: string; trail?: boolean; attempts?: StoredAttempt[]; sendPreview?: boolean }) {
  // The summary has counts, not ordered attempt records. Never invent chronology or regeneration flags.
  const groups = [
    { count: energy.eligibleCompletedAttempts, label: 'Completed', style: 'completed' },
    { count: energy.interruptedAttempts, label: 'Interrupted', style: 'interrupted' },
    { count: energy.unsupportedAttempts, label: 'Unsupported', style: 'unsupported' },
    { count: energy.unknownAttempts, label: 'Unclassified', style: 'unknown' },
  ];
  return <section className="energy-section" aria-label={label}>
    <div className="energy-surface"><h3>{label}</h3>
      <p className="energy-number" aria-live="polite">{energyText(energy.estimatedWh)} <span>Wh</span></p>
      <p className="energy-comparison">{ledComparison(energy.estimatedWh)}</p>
      <p>{energy.eligibleCompletedAttempts} {sendPreview ? 'submitted request' : 'completed exchange'}{energy.eligibleCompletedAttempts === 1 ? '' : 's'}</p>
      {trail && attempts !== undefined && <ol className="chronological-trail" aria-label="Chronological attempt trail">
        {[...attempts].sort((a, b) => a.startedAt - b.startedAt || a.attemptId.localeCompare(b.attemptId)).slice(-12).map(attempt => <li key={attempt.attemptId}>
          <time dateTime={new Date(attempt.startedAt).toISOString()}>{new Date(attempt.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
          {' · '}{sendPreview ? 'sent' : attempt.status}{!sendPreview && attempt.explicitRegeneration ? ' · ↻ Regeneration' : ''}
          {attempt.workload !== 'text' ? ` · ${attempt.workload} workload` : ''}
        </li>)}
        {!attempts.length && <li>No recorded attempts in this session.</li>}
        {attempts.length > 12 && <li>Showing the latest 12 of {attempts.length} attempts.</li>}
      </ol>}
      {trail && attempts === undefined && <div className="attempt-trail" aria-label="Activity breakdown">
        {groups.filter(group => group.count > 0).map(group => <div key={group.style} className="attempt-group">
          <span className="attempt-marks" aria-hidden="true">{Array.from({ length: Math.min(group.count, 12) }, (_, index) => <i key={index} className={`attempt-mark ${group.style}`}/>)}</span>
          <span>{group.count} {group.label.toLowerCase()}</span>
        </div>)}
        {!groups.some(group => group.count) && <p>Your session trail starts with your first exchange.</p>}
        <p className="trail-note">Grouped by status; each mark is one attempt. Up to 12 marks per group.</p>
      </div>}
    </div><Coverage energy={energy}/>
  </section>;
}
