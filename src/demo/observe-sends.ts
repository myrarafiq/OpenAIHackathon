/** Presentation-only submission signals. Never reads composer contents. */
export class SendGate {
  private last = -Infinity;
  accept(trusted: boolean, eligible: boolean, now: number) {
    if (!trusted || !eligible || now - this.last < 750) return false;
    this.last = now;
    return true;
  }
}

export function observeSends(doc: Document, onSend: () => void) {
  const gate = new SendGate();
  const composer = '#prompt-textarea, #mobile-composer-prompt';
  const send = '[data-testid="send-button"], button[aria-label="Send prompt"], button[aria-label="Send message"], button#composer-submit-button';
  const enabled = (button: Element | null) => !!button && !button.matches(':disabled, [aria-disabled="true"], [data-testid="stop-button"]') && !/stop/i.test(button.getAttribute('aria-label') ?? '');
  const available = () => enabled(doc.querySelector(send));
  const record = (event: Event, eligible: boolean) => {
    if (gate.accept(event.isTrusted, eligible, Date.now())) onSend();
  };
  const click = (event: MouseEvent) => {
    const target = event.target instanceof Element ? event.target.closest(send) : null;
    record(event, event.button === 0 && !!doc.querySelector(composer) && enabled(target));
  };
  const key = (event: KeyboardEvent) => {
    const target = event.target instanceof Element ? event.target.closest(composer) : null;
    record(event, !!target && event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.repeat && !event.isComposing && available());
  };
  const submit = (event: SubmitEvent) => {
    const form = event.target instanceof HTMLFormElement ? event.target : null;
    record(event, !!form?.querySelector(composer) && available());
  };
  doc.addEventListener('click', click, true);
  doc.addEventListener('keydown', key, true);
  doc.addEventListener('submit', submit, true);
  return () => {
    doc.removeEventListener('click', click, true);
    doc.removeEventListener('keydown', key, true);
    doc.removeEventListener('submit', submit, true);
  };
}
