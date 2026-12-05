// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isComposerEnter, isSendButton, observeSends, SendGate } from './observe-sends';
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });
describe('direct presentation send actions',()=>{
  it('deduplicates pointerdown, click and Enter for one send',()=>{
    const gate=new SendGate();
    expect(gate.accept(true,true,1000)).toBe(true);
    expect(gate.accept(true,true,1010)).toBe(false);
    expect(gate.accept(true,true,1020)).toBe(false);
    expect(gate.accept(true,true,2000)).toBe(true);
  });
  it('recognizes the live Send label without any composer ID or user-message markup',()=>{
    const button=document.createElement('button');button.setAttribute('aria-label','Send');
    expect(isSendButton(button)).toBe(true);
    button.disabled=true;expect(isSendButton(button)).toBe(false);
    button.disabled=false;button.id='composer-submit-button';button.setAttribute('aria-label','Stop streaming');
    expect(isSendButton(button)).toBe(false);
  });
  it('rejects synthetic events and ineligible events',()=>{
    const gate=new SendGate();expect(gate.accept(false,true,1)).toBe(false);expect(gate.accept(true,false,2)).toBe(false);
    const button=document.createElement('button');button.setAttribute('aria-label','Send');document.body.append(button);
    const sent=vi.fn();const dispose=observeSends(document,sent);button.click();expect(sent).not.toHaveBeenCalled();dispose();button.remove();
  });
});

describe('composer keyboard scope', () => {
  it('rejects unrelated textareas even when a Send button exists elsewhere', () => {
    document.body.innerHTML = '<textarea id="notes"></textarea><button aria-label="Send">Send</button>';
    expect(isComposerEnter(document.querySelector('#notes')!, document)).toBe(false);
  });
  it('supports the known ChatGPT composer and form-scoped alternate layouts', () => {
    document.body.innerHTML = '<div contenteditable="true" id="prompt-textarea"></div><button aria-label="Send">Send</button>';
    expect(isComposerEnter(document.querySelector('#prompt-textarea')!, document)).toBe(true);
    document.body.innerHTML = '<form><div role="textbox" contenteditable="true"></div><button aria-label="Send">Send</button></form>';
    expect(isComposerEnter(document.querySelector('[role="textbox"]')!, document)).toBe(true);
    document.querySelector('button')!.disabled = true;
    expect(isComposerEnter(document.querySelector('[role="textbox"]')!, document)).toBe(false);
  });
});

describe('Posie surface isolation', () => {
  it('excludes events crossing the companion ShadowRoot while preserving external Send actions', () => {
    // Bypass only the trusted-event gate to exercise routing in a DOM test.
    vi.spyOn(SendGate.prototype, 'accept').mockReturnValue(true);
    const host = document.createElement('div'); document.body.append(host);
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<button aria-label="Send">Send</button>';
    const outside = document.createElement('button'); outside.setAttribute('aria-label', 'Send'); document.body.append(outside);
    const sent = vi.fn(); const off = observeSends(document, sent, shadow);
    shadow.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, button: 0 }));
    expect(sent).not.toHaveBeenCalled();
    outside.click(); expect(sent).toHaveBeenCalledOnce(); off();
  });
});
