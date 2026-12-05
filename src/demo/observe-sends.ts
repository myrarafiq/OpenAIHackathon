/** Presentation-only submission intent. No message DOM or contents are read. */
export class SendGate {
  private last = -Infinity;
  accept(trusted: boolean, eligible: boolean, now: number) {
    if (!trusted || !eligible || now - this.last < 750) return false;
    this.last = now; return true;
  }
}
export function isSendButton(button: Element | null): boolean {
  if (!button || button.matches(':disabled,[aria-disabled="true"]')) return false;
  const label=button.getAttribute('aria-label') ?? button.getAttribute('title') ?? '';
  if (/stop|voice|dictat/i.test(label)) return false;
  return /^(send|send prompt|send message)$/i.test(label.trim()) || button.matches('[data-testid="send-button"],#composer-submit-button') || button.querySelector('[data-testid="send-icon"]') !== null || button.textContent?.trim() === 'Send';
}
export function observeSends(doc: Document, onSend: () => void) {
  const gate=new SendGate();
  const win=doc.defaultView!;
  const composer='[contenteditable]:not([contenteditable="false"]),textarea,[role="textbox"]';
  const targetOf=(event:Event)=>event.composedPath().find(node=>node instanceof Element) as Element|undefined;
  const record=(event:Event,eligible:boolean)=>{if(gate.accept(event.isTrusted,eligible,Date.now()))onSend();};
  const pointer=(event:MouseEvent|PointerEvent)=>record(event,event.button===0 && isSendButton(targetOf(event)?.closest('button') ?? null));
  const key=(event:KeyboardEvent)=>{
    const target=targetOf(event);
    const editable=target?.closest(composer);
    const sendAvailable=[...doc.querySelectorAll('button')].some(isSendButton);
    record(event,!!editable && event.key==='Enter' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.repeat && !event.isComposing && sendAvailable);
  };
  // Pointerdown survives page handlers replacing the button before click.
  win.addEventListener('pointerdown',pointer,true);
  win.addEventListener('click',pointer,true);
  win.addEventListener('keydown',key,true);
  return()=>{
    win.removeEventListener('pointerdown',pointer,true);
    win.removeEventListener('click',pointer,true);
    win.removeEventListener('keydown',key,true);
  };
}
