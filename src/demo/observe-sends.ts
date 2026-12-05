/** Presentation-only structural signals. Never reads message contents. */
export class SubmittedTurnTracker {
  private seen = new WeakSet<Element>();
  private armedUntil = 0;
  constructor(private doc: Document, private onSend: () => void) { this.scan(0); }
  arm(now: number) { this.armedUntil = now + 60_000; }
  cancel() { this.armedUntil = 0; }
  scan(now: number) {
    let added = false;
    for (const turn of this.doc.querySelectorAll('[data-message-author-role="user"]')) {
      if (!this.seen.has(turn)) { this.seen.add(turn); added = true; }
    }
    if (added && this.armedUntil > now) { this.cancel(); this.onSend(); }
  }
}

export function observeSends(doc: Document, onSend: () => void) {
  const tracker = new SubmittedTurnTracker(doc, onSend);
  const composer = '#prompt-textarea, #mobile-composer-prompt, [contenteditable="true"][role="textbox"], textarea[placeholder]';
  const send = '[data-testid="send-button"], button[aria-label="Send prompt"], button[aria-label="Send message"], button[aria-label="Send"], #composer-submit-button';
  const win = doc.defaultView!;
  const targetOf = (event: Event) => event.composedPath().find(node => node instanceof Element) as Element | undefined;
  const input = (event: Event) => {
    if (event.isTrusted && targetOf(event)?.closest(composer)) tracker.arm(Date.now());
  };
  const key = (event: KeyboardEvent) => {
    if (event.isTrusted && targetOf(event)?.closest(composer) && event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.repeat && !event.isComposing) tracker.arm(Date.now());
  };
  const click = (event: MouseEvent) => {
    if (!event.isTrusted) return;
    const target = targetOf(event);
    const button = target?.closest(send);
    const inComposer = target?.closest(composer) || target?.closest('form')?.querySelector(composer);
    if (button && !button.matches(':disabled, [aria-disabled="true"]') && !/stop/i.test(button.getAttribute('aria-label') ?? '')) tracker.arm(Date.now());
    else if (!inComposer) tracker.cancel();
  };
  const submit = (event: SubmitEvent) => {
    if (event.isTrusted && targetOf(event)?.querySelector(composer)) tracker.arm(Date.now());
  };
  const cancel = () => tracker.cancel();
  // Window capture runs before page-level handlers can stop propagation.
  win.addEventListener('beforeinput', input, true);
  win.addEventListener('keydown', key, true);
  win.addEventListener('click', click, true);
  win.addEventListener('submit', submit, true);
  win.addEventListener('popstate', cancel);
  const observer = new MutationObserver(() => tracker.scan(Date.now()));
  observer.observe(doc.body, {childList:true, subtree:true, attributes:true, attributeFilter:['data-message-author-role']});
  return () => {
    observer.disconnect();
    win.removeEventListener('beforeinput', input, true);
    win.removeEventListener('keydown', key, true);
    win.removeEventListener('click', click, true);
    win.removeEventListener('submit', submit, true);
    win.removeEventListener('popstate', cancel);
  };
}
