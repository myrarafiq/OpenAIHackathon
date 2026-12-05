import type { ActivityEvent } from '../contracts';
import { ChatGptDomReader } from './chatgpt-dom';
import { createChatGptAdapter } from './chatgpt';
import type { AdapterCallbacks, PageAdapter } from './types';

type AdapterFactory = (callbacks: AdapterCallbacks) => PageAdapter;

/** Developer-only surface. Tree-shaken out of the ordinary extension build. */
export function mountAdapterValidation(shadow: ShadowRoot,
  factory: AdapterFactory = createChatGptAdapter): () => void {
  const doc = shadow.ownerDocument;
  const style = doc.createElement('style');
  style.textContent = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    details { position: fixed; top: 12px; right: 12px; z-index: 2147483647;
      width: min(360px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto;
      border: 2px solid #8a5a25; border-radius: 12px; background: #fffdf7; color: #243a2d;
      box-shadow: 0 4px 20px #0002; font: 13px/1.5 system-ui, sans-serif; }
    summary { cursor: pointer; padding: 10px 12px; font-weight: 700; }
    section { padding: 0 12px 12px; }
    p { margin: 8px 0; } h2 { font-size: 14px; margin: 8px 0; }
    button { font: inherit; margin: 4px 4px 4px 0; padding: 6px 10px; cursor: pointer;
      color: #243a2d; background: #e7eedc; border: 1px solid #58665a; border-radius: 6px; }
    button:disabled { opacity: .55; cursor: default; }
    :focus-visible { outline: 3px solid #4f7449; outline-offset: 2px; }
    ol { padding-left: 24px; max-height: 180px; overflow: auto; }
    li, output { font: 12px/1.5 ui-monospace, monospace; overflow-wrap: anywhere; }
    output { display: block; white-space: pre-wrap; }
  `;
  const details = doc.createElement('details');
  const summary = doc.createElement('summary');
  summary.textContent = 'Developer adapter check — off';
  const section = doc.createElement('section');
  const heading = doc.createElement('h2');
  heading.textContent = 'Live DOM validation • No energy accounting';
  const explanation = doc.createElement('p');
  explanation.textContent = 'Start only when you want to test this tab. Sprout reads structural signals; it does not save or send prompts or answers. Activity metadata stays in this panel’s memory. Stop or reload ends validation.';
  const note = doc.createElement('p');
  note.textContent = 'Text profile unvalidated: ordinary-looking activity remains unknown. This is developer validation, not a live energy estimate.';
  const status = doc.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Observation off. No activity listeners attached.';
  const log = doc.createElement('ol');
  log.setAttribute('aria-label', 'Validation events, latest 100');
  const signals = doc.createElement('output');
  signals.setAttribute('aria-label', 'Structural signal snapshot');
  signals.textContent = 'No signal snapshot requested.';
  let running = false;
  let disposed = false;
  let rowNumber = 0;
  let sequence = 0;
  const attempts = new Map<string, number>();

  function append(text: string) {
    const row = doc.createElement('li');
    row.textContent = `${++rowNumber}. ${text}`;
    log.append(row);
    while (log.children.length > 100) log.firstElementChild?.remove();
  }
  function eventRow(event: ActivityEvent) {
    if (!attempts.has(event.attemptId)) {
      attempts.set(event.attemptId, ++sequence);
      if (attempts.size > 100) attempts.delete(attempts.keys().next().value!);
    }
    append(`Attempt ${attempts.get(event.attemptId)}: ${event.kind}; ${event.workload}${event.explicitRegeneration ? '; regeneration' : ''}`);
  }
  const adapter = factory({
    onEvent: eventRow,
    onCoverageGap: reason => append(`Coverage gap: ${reason}`),
    onState: state => {
      summary.textContent = `Developer adapter check — ${state.status}`;
      status.textContent = `Adapter: ${state.status}${state.reason ? ` (${state.reason})` : ''}. No energy accounting.`;
      append(`State: ${state.status}${state.reason ? `; ${state.reason}` : ''}`);
    },
  });

  function button(label: string, action: () => void) {
    const element = doc.createElement('button');
    element.type = 'button'; element.textContent = label;
    element.addEventListener('click', event => { if (event.isTrusted) action(); });
    return element;
  }
  const start = button('Start validation', () => {
    if (running || disposed) return;
    running = true;
    start.disabled = true; stop.disabled = false; retry.disabled = false;
    append('Started by tester. Existing turns baselined; no backfill.');
    adapter.setEnabled(true);
  });
  function stopValidation() {
    if (!running || disposed) return;
    adapter.setEnabled(false);
    running = false;
    start.disabled = false; stop.disabled = true; retry.disabled = true;
    append('Stopped. No activity listeners attached.');
  }
  const stop = button('Stop validation', stopValidation);
  stop.disabled = true;
  const retry = button('Retry with fresh baseline', () => {
    if (!running || disposed) return;
    append('Retry requested. Existing turns baselined; no backfill.');
    adapter.retry();
  });
  retry.disabled = true;
  const inspect = button('Inspect structural signals', () => {
    // One explicit snapshot, no polling. Never serialize the PageSignals object:
    // it contains ephemeral turn and route identities used only by the reader.
    const reader = new ChatGptDomReader(doc);
    const root = reader.getRoot();
    const page = reader.read('');
    signals.textContent = [
      `Main found: ${!!root}`, `Composer found: ${!!(root && reader.getComposer(root))}`,
      `Essential structure available: ${page.available}`, `Generating signal: ${page.generating}`,
      `Visible user turns: ${page.turns.filter(t => t.role === 'user').length}`,
      `Visible assistant turns: ${page.turns.filter(t => t.role === 'assistant').length}`,
      `Completed-control signals: ${page.turns.filter(t => t.finished).length}`,
      `Composer classification: ${page.composerWorkload}`, 'Text profile: unvalidated',
    ].join('\n');
  });
  const clear = button('Clear panel log', () => {
    log.replaceChildren(); rowNumber = 0;
    signals.textContent = 'No signal snapshot requested.';
    // Keep in-flight attempt aliases stable until validation stops/reloads.
  });
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && details.open) { details.open = false; summary.focus(); }
  };
  details.addEventListener('keydown', onKey);
  const onHide = () => stopValidation();
  doc.defaultView?.addEventListener('pagehide', onHide);
  const logHeading = doc.createElement('h2');
  logHeading.textContent = 'Metadata log (latest 100)';
  section.append(heading, explanation, note, status, start, stop, retry, inspect, clear, signals, logHeading, log);
  details.append(summary, section);
  shadow.append(style, details);
  return () => {
    if (disposed) return;
    adapter.dispose();
    disposed = true;
    attempts.clear();
    doc.defaultView?.removeEventListener('pagehide', onHide);
    style.remove(); details.remove();
  };
}
