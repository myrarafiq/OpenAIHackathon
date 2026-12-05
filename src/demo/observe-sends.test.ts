// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { observeSends, SubmittedTurnTracker } from './observe-sends';
afterEach(() => document.body.replaceChildren());
function turn() { const node=document.createElement('div');node.dataset.messageAuthorRole='user';document.body.append(node);return node; }
describe('presentation submitted turns', () => {
  it('baselines history and counts a newly rendered submission once across mutations', () => {
    turn(); const sent=vi.fn();const tracker=new SubmittedTurnTracker(document,sent);
    tracker.arm(1000);turn();tracker.scan(1010);tracker.scan(1020);
    expect(sent).toHaveBeenCalledTimes(1);
    tracker.arm(2000);turn();tracker.scan(2010);
    expect(sent).toHaveBeenCalledTimes(2);
  });
  it('does not count history, empty Enter, expired interaction, or cancelled navigation', () => {
    const sent=vi.fn();const tracker=new SubmittedTurnTracker(document,sent);
    turn();tracker.scan(10);
    tracker.arm(100);tracker.scan(200);
    turn();tracker.scan(60101);
    tracker.arm(70000);tracker.cancel();turn();tracker.scan(70001);
    expect(sent).not.toHaveBeenCalled();
  });
  it('ignores synthetic keyboard events even when a user turn is inserted', async () => {
    const composer=document.createElement('div');composer.id='prompt-textarea';document.body.append(composer);
    const sent=vi.fn();const dispose=observeSends(document,sent);
    composer.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
    turn();await new Promise(resolve=>setTimeout(resolve,0));
    expect(sent).not.toHaveBeenCalled();dispose();
  });
});
