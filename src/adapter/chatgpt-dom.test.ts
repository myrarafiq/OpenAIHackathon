// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatGptDomReader, relevantMutation } from './chatgpt-dom';
import { createChatGptAdapter } from './chatgpt';
import type { ActivityEvent } from '../contracts';

const shell = `<main><section id="turns"></section><form><textarea id="prompt-textarea"></textarea>
  <button type="submit" aria-label="Send message">Send</button></form></main>`;
const answer = `<article><div data-message-author-role="assistant" data-message-id="assistant-1">Private answer</div>
  <button data-testid="copy-turn-action-button">Copy</button></article>`;

beforeEach(() => {
  document.body.innerHTML = shell;
  // jsdom has no layout. Visibility policy remains separately checked for hidden
  // attributes; this substitutes only non-zero layout rectangles in fixtures.
  vi.spyOn(Element.prototype, 'getClientRects').mockImplementation(() => [{ width: 1, height: 1 }] as unknown as DOMRectList);
});
afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });

describe('candidate ChatGPT DOM signals', () => {
  it('recognizes the composer but defaults unvalidated workloads to unknown', () => {
    const result = new ChatGptDomReader(document).read('/');
    expect(result).toMatchObject({ available: true, generating: false, composerWorkload: 'unknown', turns: [] });
  });

  it('recognizes the inspected logged-out composer alternative', () => {
    document.querySelector('textarea')!.id = 'mobile-composer-prompt';
    expect(new ChatGptDomReader(document).read('/').available).toBe(true);
  });

  it('fails closed when the composer/form disappears or is hidden', () => {
    document.querySelector('form')!.hidden = true;
    expect(new ChatGptDomReader(document).read('/').available).toBe(false);
    document.querySelector('form')!.remove();
    expect(new ChatGptDomReader(document).read('/').available).toBe(false);
  });

  it('requires a positive completion control and reads no message text', () => {
    document.getElementById('turns')!.innerHTML = answer;
    const body = document.querySelector('[data-message-author-role]')!;
    Object.defineProperty(body, 'textContent', { get: () => { throw new Error('Text must not be read'); } });
    Object.defineProperty(body, 'innerHTML', { get: () => { throw new Error('HTML must not be read'); } });
    const reader = new ChatGptDomReader(document, true);
    expect(reader.read('/').turns[0]).toMatchObject({ finished: true, streaming: false, workload: 'text' });
    document.querySelector('[data-testid="copy-turn-action-button"]')!.remove();
    expect(reader.read('/').turns[0].finished).toBe(false);
  });

  it('ignores hidden stale stop and copy controls', () => {
    document.getElementById('turns')!.innerHTML = answer;
    document.querySelector('article button')!.setAttribute('aria-hidden', 'true');
    document.querySelector('form')!.insertAdjacentHTML('beforeend', '<button hidden aria-label="Stop generating">Stop</button>');
    const result = new ChatGptDomReader(document).read('/');
    expect(result.generating).toBe(false);
    expect(result.turns[0].finished).toBe(false);
  });

  it('combines a stop control and per-answer busy signals without reading streamed text', () => {
    document.getElementById('turns')!.innerHTML = answer;
    document.querySelector('[data-message-author-role]')!.setAttribute('data-is-streaming', 'true');
    expect(new ChatGptDomReader(document).read('/')).toMatchObject({ generating: true, turns: [{ streaming: true }] });
  });

  it.each([
    '<div data-testid="attachment"></div>', '<img src="data:," alt="">',
    '<button aria-label="Web search, click to remove"></button>',
    '<div data-testid="tool-call"></div>', '<audio></audio>',
  ])('classifies known media/tool markers conservatively: %s', markup => {
    document.querySelector('form')!.insertAdjacentHTML('beforeend', markup);
    expect(new ChatGptDomReader(document, true).read('/').composerWorkload).toBe('unsupported');
  });

  it('keeps node identity stable and rejects ambiguous duplicate message IDs', () => {
    document.getElementById('turns')!.innerHTML = answer;
    const reader = new ChatGptDomReader(document);
    expect(reader.read('/').turns[0].key).toBe(reader.read('/').turns[0].key);
    document.getElementById('turns')!.insertAdjacentHTML('beforeend', answer);
    expect(reader.read('/').available).toBe(false);
  });

  it('filters out streaming text changes but notices structural controls', async () => {
    const records: MutationRecord[] = [];
    const observer = new MutationObserver(batch => records.push(...batch));
    const main = document.querySelector('main')!;
    observer.observe(main, { subtree: true, childList: true, characterData: true });
    document.getElementById('turns')!.append(document.createTextNode('streamed words'));
    await Promise.resolve();
    expect(records.some(relevantMutation)).toBe(false);
    records.length = 0;
    document.querySelector('form')!.insertAdjacentHTML('beforeend', '<button aria-label="Stop generating">Stop</button>');
    await Promise.resolve();
    expect(records.some(relevantMutation)).toBe(true);
    observer.disconnect();
  });
});

describe('DOM adapter ownership and cleanup', () => {
  it('stays paused until enabled and rejects synthetic submission events', async () => {
    const events: ActivityEvent[] = [];
    const adapter = createChatGptAdapter({ onEvent: e => events.push(e), onState: () => {}, onCoverageGap: () => {} });
    expect(adapter.getState()).toEqual({ status: 'paused' });
    adapter.setEnabled(true);
    document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true }));
    document.getElementById('turns')!.innerHTML = `<article><div data-message-author-role="user" data-message-id="u">Secret</div></article>${answer}`;
    await Promise.resolve(); await Promise.resolve();
    expect(events).toEqual([]);
    adapter.dispose();
    expect(adapter.getState()).toEqual({ status: 'paused' });
  });

  it('detects essential DOM loss, requires retry, and disconnects on dispose', async () => {
    const adapter = createChatGptAdapter({ onEvent: () => {}, onState: () => {}, onCoverageGap: () => {} });
    adapter.setEnabled(true);
    const form = document.querySelector('form')!;
    form.remove();
    await Promise.resolve(); await Promise.resolve();
    expect(adapter.getState()).toMatchObject({ status: 'unavailable' });
    document.querySelector('main')!.append(form);
    await Promise.resolve(); await Promise.resolve();
    expect(adapter.getState()).toMatchObject({ status: 'unavailable' });
    adapter.retry();
    expect(adapter.getState()).toEqual({ status: 'ready' });
    adapter.dispose();
    document.querySelector('main')!.remove();
    await Promise.resolve(); await Promise.resolve();
    expect(adapter.getState()).toEqual({ status: 'paused' });
  });

  it('detects a hidden composer form even though it is not itself a lifecycle selector', async () => {
    const adapter = createChatGptAdapter({ onEvent: () => {}, onState: () => {}, onCoverageGap: () => {} });
    adapter.setEnabled(true);
    document.querySelector('form')!.hidden = true;
    await Promise.resolve(); await Promise.resolve();
    expect(adapter.getState()).toEqual({ status: 'unavailable', reason: 'page-unavailable' });
    adapter.dispose();
  });

  it('recovers from main replacement on a single explicit retry', async () => {
    const adapter = createChatGptAdapter({ onEvent: () => {}, onState: () => {}, onCoverageGap: () => {} });
    adapter.setEnabled(true);
    document.body.innerHTML = shell;
    await Promise.resolve(); await Promise.resolve();
    expect(adapter.getState()).toMatchObject({ status: 'unavailable' });
    adapter.retry();
    expect(adapter.getState()).toEqual({ status: 'ready' });
    adapter.dispose();
  });
});
