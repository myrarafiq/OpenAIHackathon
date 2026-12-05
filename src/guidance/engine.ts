export const TIPS = {
  clarify: { title: 'A small idea', body: 'A clearer requirement may help the next attempt. Try adding the format or example you want.' },
  detail: { title: 'A small idea', body: 'For your next request, name the level of detail you need: a quick answer, a few bullets, or a deep explanation.' },
};
export type TipId = keyof typeof TIPS;
export type GuidanceState = { enabled: boolean; sessions: Record<string, { tip: TipId; dismissed: boolean; at: number }> };
export const emptyGuidance = (): GuidanceState => ({ enabled: true, sessions: {} });
export type Evidence = { sessionId: string; completed: number; regenerations: number; afterCompletion: boolean; typing: boolean; streaming: boolean };
export function chooseTip(evidence: Evidence): TipId | null {
  if (!evidence.afterCompletion || evidence.typing || evidence.streaming) return null;
  if (evidence.regenerations >= 2) return 'clarify';
  if (evidence.completed >= 3) return 'detail';
  return null;
}
export type GuidanceAction = { kind: 'read' } | { kind: 'enabled'; enabled: boolean }
  | { kind: 'dismiss'; sessionId: string } | { kind: 'claim'; evidence: Evidence };
export function transition(state: GuidanceState, action: GuidanceAction, now = Date.now()): { state: GuidanceState; claimed: TipId | null } {
  const sessions = Object.fromEntries(Object.entries(state.sessions).filter(([, record]) => now - record.at < 30 * 86400000)
    .sort((a, b) => b[1].at - a[1].at).slice(0, 200));
  const next = { ...state, sessions };
  if (action.kind === 'enabled') next.enabled = action.enabled;
  if (action.kind === 'dismiss' && sessions[action.sessionId]) sessions[action.sessionId] = { ...sessions[action.sessionId], dismissed: true };
  if (action.kind !== 'claim' || !next.enabled || sessions[action.evidence.sessionId]) return { state: next, claimed: null };
  const tip = chooseTip(action.evidence);
  if (!tip) return { state: next, claimed: null };
  if (Object.keys(sessions).length >= 200) delete sessions[Object.keys(sessions).at(-1)!];
  sessions[action.evidence.sessionId] = { tip, dismissed: false, at: now };
  return { state: next, claimed: tip };
}
export const EDUCATION = [
  { title: 'Electricity is only part of the story', body: 'AI also relies on hardware, cooling, and infrastructure. Sprout’s MVP focuses on an electricity estimate.' },
  { title: 'Different tasks have different footprints', body: 'Model choice, output length, and reasoning can affect resource requirements. This prototype uses a coarse benchmark.' },
  { title: 'Useful work matters', body: 'The goal is deliberate use that helps you complete your task.' },
  { title: 'Reflect before repeating', body: 'If an answer already meets your need, keep it handy instead of generating it again.' },
];
