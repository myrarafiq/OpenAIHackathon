// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { isSendButton, observeSends, SendGate } from './observe-sends';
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
