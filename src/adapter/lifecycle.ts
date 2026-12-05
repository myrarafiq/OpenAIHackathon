import type { ActivityEvent, Workload } from '../contracts';
import type { AdapterCallbacks, AdapterState, CoverageGap, PageSignals, TurnSignal } from './types';

export const INTENT_TIMEOUT_MS = 5_000;
export const ATTEMPT_TIMEOUT_MS = 15 * 60_000;

type Intent = { at: number; workload: Workload; regeneration: boolean; userKey?: string; assistantKey?: string };
type Attempt = {
  id: string; at: number; workload: Workload; regeneration: boolean;
  userKey: string; assistantKey?: string; sawGenerating: boolean;
};

function combineWorkload(a: Workload, b: Workload): Workload {
  if (a === 'unsupported' || b === 'unsupported') return 'unsupported';
  return a === 'text' && b === 'text' ? 'text' : 'unknown';
}

/** Pure lifecycle machine. Never retains message content or DOM references. */
export class ActivityLifecycle {
  private enabled = false;
  private blocked = false;
  private state: AdapterState = { status: 'paused' };
  private routeKey = '';
  private known = new Set<string>();
  private intent?: Intent;
  private attempt?: Attempt;
  private uninitiated = false;

  constructor(private callbacks: AdapterCallbacks,
    private now: () => number = Date.now,
    private id: () => string = () => crypto.randomUUID()) {}

  getState(): AdapterState { return { ...this.state }; }

  getDeadline(): number | undefined {
    return this.attempt ? this.attempt.at + ATTEMPT_TIMEOUT_MS
      : this.intent ? this.intent.at + INTENT_TIMEOUT_MS : undefined;
  }

  private update(status: AdapterState['status'], reason?: CoverageGap) {
    if (status === this.state.status && reason === this.state.reason) return;
    this.state = { status, ...(reason ? { reason } : {}) };
    this.callbacks.onState(this.getState());
  }

  private baseline(page: PageSignals) {
    this.routeKey = page.routeKey;
    this.known = new Set(page.turns.map(turn => turn.key));
    this.intent = undefined;
    this.uninitiated = page.generating;
    if (page.generating && this.enabled) this.callbacks.onCoverageGap('uninitiated-generation');
  }

  setEnabled(enabled: boolean, page: PageSignals) {
    if (enabled === this.enabled) return;
    this.finish('attempt_interrupted');
    this.enabled = enabled;
    this.blocked = false;
    this.baseline(page);
    if (!enabled) { this.update('paused'); return; }
    if (!page.available) { this.fail('page-unavailable'); return; }
    this.update('ready');
  }

  retry(page: PageSignals) {
    if (!this.enabled) return;
    this.finish('attempt_interrupted');
    this.blocked = false;
    this.baseline(page);
    if (!page.available) { this.fail('page-unavailable'); return; }
    this.update('ready');
  }

  private emit(kind: ActivityEvent['kind'], attempt: Attempt) {
    this.callbacks.onEvent({ schemaVersion: 1, eventId: this.id(), attemptId: attempt.id,
      observedAt: this.now(), kind, workload: attempt.workload,
      explicitRegeneration: attempt.regeneration });
  }

  private finish(kind: 'attempt_completed' | 'attempt_interrupted') {
    const attempt = this.attempt;
    this.attempt = undefined;
    if (attempt) this.emit(kind, attempt);
  }

  private fail(reason: CoverageGap) {
    this.finish('attempt_interrupted');
    this.intent = undefined;
    this.blocked = true;
    this.callbacks.onCoverageGap(reason);
    this.update('unavailable', reason);
  }

  interrupt(reason: 'navigation' | 'page-unavailable') {
    if (!this.enabled) return;
    this.fail(reason);
  }

  stop() {
    if (!this.enabled || this.blocked) return;
    this.finish('attempt_interrupted');
    this.intent = undefined;
    this.uninitiated = true; // Do not adopt the remaining partial generation.
    this.update('ready');
  }

  submission(page: PageSignals, regeneration = false) {
    this.observe(page);
    if (!this.enabled || this.blocked || this.attempt || this.intent || page.generating) return;
    const user = page.turns.findLast(turn => turn.role === 'user');
    const assistant = page.turns.findLast(turn => turn.role === 'assistant');
    if (regeneration && (!user || !assistant || !assistant.finished)) return;
    this.intent = { at: this.now(), workload: regeneration && user ? user.workload : page.composerWorkload,
      regeneration, userKey: user?.key, assistantKey: assistant?.key };
  }

  private begin(user: TurnSignal, intent: Intent, page: PageSignals) {
    this.intent = undefined;
    this.attempt = { id: this.id(), at: this.now(), userKey: user.key,
      workload: combineWorkload(intent.workload, user.workload),
      regeneration: intent.regeneration, sawGenerating: page.generating,
      ...(intent.regeneration ? { assistantKey: intent.assistantKey } : {}) };
    this.emit('attempt_started', this.attempt);
    this.update('generating');
  }

  observe(page: PageSignals) {
    if (!this.enabled || this.blocked) return;
    if (!page.available) { this.fail('page-unavailable'); return; }
    const now = this.now();
    if (this.intent && now - this.intent.at >= INTENT_TIMEOUT_MS) this.intent = undefined;
    if (page.routeKey !== this.routeKey) {
      // ChatGPT assigns /c/... to a submitted new chat. Preserve the attempt only
      // if its user turn survives; all other route changes reset the baseline.
      const userKey = this.attempt?.userKey;
      const confirmedNewUser = page.turns.some(turn => turn.role === 'user' && !this.known.has(turn.key));
      const promotion = this.routeKey === '/' && /^\/c\/[^/]+$/.test(page.routeKey)
        && ((userKey && page.turns.some(turn => turn.key === userKey))
          || (this.intent && !this.intent.regeneration && confirmedNewUser))
        && [...this.known].every(key => page.turns.some(turn => turn.key === key));
      if (!promotion) {
        if (this.attempt) this.callbacks.onCoverageGap('navigation');
        this.finish('attempt_interrupted');
        this.baseline(page);
        this.update('ready');
        return;
      }
      this.routeKey = page.routeKey;
    }
    if (this.attempt && now - this.attempt.at >= ATTEMPT_TIMEOUT_MS) { this.fail('timeout'); return; }

    const newUsers = page.turns.filter(turn => turn.role === 'user' && !this.known.has(turn.key));
    if (this.intent && !this.intent.regeneration && newUsers.length === 1) {
      this.begin(newUsers[0], this.intent, page);
    } else if (this.intent?.regeneration) {
      const intent = this.intent;
      const user = page.turns.find(turn => turn.key === intent.userKey);
      const assistant = page.turns.findLast(turn => turn.role === 'assistant');
      // A click alone is not an attempt. Require a reset/busy signal or a new
      // assistant node; the prior answer's completed controls cannot settle it.
      if (user && assistant && (assistant.key !== intent.assistantKey
        || ((page.generating || assistant.streaming) && !assistant.finished))) {
        this.begin(user, intent, page);
        if (this.attempt) this.attempt.assistantKey = assistant.key;
      }
    } else if (newUsers.length || (page.generating && !this.attempt && !this.uninitiated)) {
      this.callbacks.onCoverageGap('uninitiated-generation');
      this.uninitiated = true;
    }

    const attempt = this.attempt;
    if (attempt) {
      const userIndex = page.turns.findIndex(turn => turn.key === attempt.userKey);
      if (userIndex < 0 || newUsers.length > 1) { this.fail('page-unavailable'); return; }
      const assistant = page.turns.slice(userIndex + 1).find(turn => turn.role === 'assistant'
        && (attempt.regeneration || !this.known.has(turn.key) || turn.key === attempt.assistantKey));
      attempt.workload = combineWorkload(attempt.workload, page.turns[userIndex].workload);
      attempt.sawGenerating ||= page.generating;
      if (assistant) {
        if (attempt.assistantKey && assistant.key !== attempt.assistantKey) { this.fail('page-unavailable'); return; }
        attempt.assistantKey = assistant.key;
        attempt.sawGenerating ||= assistant.streaming;
        attempt.workload = combineWorkload(attempt.workload, assistant.workload);
        if (assistant.failed) { this.fail('response-error'); return; }
        if (assistant.finished && !assistant.streaming && !page.generating) {
          if (!attempt.sawGenerating) {
            attempt.workload = combineWorkload(attempt.workload, 'unknown');
            this.callbacks.onCoverageGap('unconfirmed-completion');
          }
          if (attempt.workload !== 'text') this.callbacks.onCoverageGap(
            attempt.workload === 'unsupported' ? 'unsupported-workload' : 'unknown-workload');
          this.finish('attempt_completed');
          this.update('ready');
        }
      }
    }
    this.known = new Set(page.turns.map(turn => turn.key));
    if (!page.generating) this.uninitiated = false;
  }
}
