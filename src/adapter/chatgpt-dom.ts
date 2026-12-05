import type { Workload } from '../contracts';
import type { PageSignals, TurnSignal } from './types';

/** Candidate DOM profile. Only composer structure was inspected live.
 * Completion/regeneration selectors require the manual checklist in docs.
 * No class names, page internals, text bodies, or network payloads are read.
 */
export const selectors = {
  root: 'main',
  composer: '#prompt-textarea, #mobile-composer-prompt',
  turn: '[data-message-author-role="user"], [data-message-author-role="assistant"]',
  send: 'button[data-testid="send-button"], button[aria-label="Send message"]',
  stop: 'button[data-testid="stop-button"], button[aria-label="Stop generating"]',
  regenerate: 'button[data-testid="regenerate-response-button"], button[aria-label="Regenerate response"]',
  finished: 'button[data-testid="copy-turn-action-button"], button[aria-label="Copy response"]',
  streaming: '[data-is-streaming="true"], [aria-busy="true"]',
  error: '[data-testid="conversation-turn-error"], [data-message-error="true"]',
  unsupported: '[data-testid="file-thumbnail"], [data-testid="attachment"], '
    + '[data-testid="tool-call"], [data-message-author-role="tool"], '
    + '[data-testid="image-generation"], [data-testid="voice-transcript"], '
    + 'button[aria-label^="Remove file"], button[aria-label^="Remove attachment"], '
    + 'button[aria-label="Web search, click to remove"], '
    + 'button[aria-label="Deep research, click to remove"], img, audio, video, canvas, iframe',
} as const;

export const LIVE_TEXT_PROFILE_VALIDATED = false;

function visible(element: Element): boolean {
  // Avoid hidden menu controls falsely signaling stop/completion or mode changes.
  return !element.closest('[hidden], [aria-hidden="true"]') && element.getClientRects().length > 0;
}

export function firstVisible(root: ParentNode, selector: string): Element | undefined {
  return Array.from(root.querySelectorAll(selector)).find(visible);
}

export class ChatGptDomReader {
  private identities = new WeakMap<Element, string>();
  private nextIdentity = 0;

  constructor(private document: Document, private validatedTextProfile = LIVE_TEXT_PROFILE_VALIDATED) {}

  getRoot(): Element | undefined { return firstVisible(this.document, selectors.root); }

  getComposer(root: ParentNode): Element | undefined { return firstVisible(root, selectors.composer); }

  private key(element: Element): string {
    // Only structural IDs, held in memory; never put DOM-derived IDs in events.
    const stable = element.getAttribute('data-message-id');
    if (stable) return stable;
    let key = this.identities.get(element);
    if (!key) { key = `node-${++this.nextIdentity}`; this.identities.set(element, key); }
    return key;
  }

  private workload(element: Element): Workload {
    if (firstVisible(element, selectors.unsupported)) return 'unsupported';
    return this.validatedTextProfile ? 'text' : 'unknown';
  }

  read(routeKey: string): PageSignals {
    const root = this.getRoot();
    const composer = root && this.getComposer(root);
    const form = composer?.closest('form');
    const turns: TurnSignal[] = root ? Array.from(root.querySelectorAll(selectors.turn)).filter(visible).map(element => {
      // Turn actions are often siblings of the message body in an article.
      const container = element.closest('article') ?? element;
      return {
        key: this.key(element),
        role: element.getAttribute('data-message-author-role') as TurnSignal['role'],
        workload: this.workload(container),
        streaming: element.matches(selectors.streaming) || !!firstVisible(container, selectors.streaming),
        finished: !!firstVisible(container, selectors.finished),
        failed: container.matches(selectors.error) || !!firstVisible(container, selectors.error),
      };
    }) : [];
    // Duplicate structural identities are ambiguous. Fail closed until retry.
    const unique = new Set(turns.map(turn => turn.key)).size === turns.length;
    return { routeKey, available: !!(root && composer && form && unique), turns,
      generating: !!(root && firstVisible(root, selectors.stop)) || turns.some(turn => turn.streaming),
      composerWorkload: form ? this.workload(form) : 'unknown' };
  }
}

const structural = [selectors.root, selectors.composer, selectors.turn, selectors.stop,
  selectors.finished, selectors.streaming, selectors.error, selectors.unsupported].join(', ');

export function relevantMutation(record: MutationRecord): boolean {
  // The observer already filters attribute names. Always inspect these changes:
  // removing a busy marker or renaming a stop control makes the target stop
  // matching its former selector, but can still change the lifecycle.
  if (record.type === 'attributes') return record.target instanceof Element;
  // Streaming text/formatting changes do not cause a full transcript scan.
  return [...record.addedNodes, ...record.removedNodes].some(node => node instanceof Element
    && (node.matches(structural) || !!node.querySelector(structural)));
}
