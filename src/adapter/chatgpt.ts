import { ChatGptDomReader, firstVisible, relevantMutation, selectors } from './chatgpt-dom';
import { ActivityLifecycle } from './lifecycle';
import type { AdapterCallbacks, PageAdapter, PageSignals } from './types';

type AdapterOptions = AdapterCallbacks & {
  document?: Document;
  window?: Window;
  /** For vetted DOM fixtures/profiles only. Production defaults to unknown. */
  validatedTextProfile?: boolean;
};

/** Event-driven isolated-world adapter. It never submits, stops or modifies a chat. */
export function createChatGptAdapter(options: AdapterOptions): PageAdapter {
  const doc = options.document ?? document;
  const win = options.window ?? window;
  const reader = new ChatGptDomReader(doc, options.validatedTextProfile);
  const lifecycle = new ActivityLifecycle(options);
  let enabled = false;
  let disposed = false;
  let queued = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let observedRoot: Element | undefined;
  let navigationPending = false;

  function page(): PageSignals {
    // Route used only for ephemeral equality; never emitted, logged or stored.
    return reader.read(win.location.pathname);
  }

  function scheduleDeadline() {
    clearTimeout(timer);
    const deadline = lifecycle.getDeadline();
    if (deadline !== undefined) timer = setTimeout(flush, Math.max(0, deadline - Date.now()));
  }

  function flush() {
    queued = false;
    if (disposed || !enabled) return;
    const root = reader.getRoot();
    if (root !== observedRoot) {
      // Replacing the conversation container must not silently adopt its turns.
      if (observedRoot) lifecycle.interrupt('page-unavailable');
      rootObserver.disconnect();
      observedRoot = root;
      if (root) rootObserver.observe(root, { childList: true, subtree: true, attributes: true,
        attributeFilter: ['data-is-streaming', 'aria-busy', 'data-message-error', 'hidden',
          'aria-hidden', 'data-message-id', 'data-message-author-role', 'data-testid', 'aria-label'] });
    }
    if (navigationPending) {
      navigationPending = false;
      lifecycle.retry(page());
    } else lifecycle.observe(page());
    scheduleDeadline();
  }

  function queue() {
    if (queued || disposed || !enabled) return;
    queued = true;
    queueMicrotask(flush);
  }

  const rootObserver = new MutationObserver(records => {
    if (records.some(relevantMutation)) queue();
  });
  // Detect root/composer replacement and history route changes without polling
  // or patching the page's History/React APIs. No characterData observation.
  const shellObserver = new MutationObserver(records => {
    if (win.location.pathname !== lastRoute || reader.getRoot() !== observedRoot
      || records.some(record => [...record.addedNodes, ...record.removedNodes].some(node =>
        node instanceof Element && (node.matches(selectors.root) || !!node.querySelector(selectors.root))))) queue();
    lastRoute = win.location.pathname;
  });
  let lastRoute = win.location.pathname;

  function isTrusted(event: Event) { return event.isTrusted && enabled && !disposed; }

  function intent(event: Event, regeneration = false) {
    if (!isTrusted(event)) return;
    flush(); // Capture the pre-action baseline synchronously.
    lifecycle.submission(page(), regeneration);
    scheduleDeadline();
  }

  function onSubmit(event: Event) {
    if (event.target instanceof Element && event.target.matches('form')
      && !!firstVisible(event.target, selectors.composer)) intent(event);
  }

  function onKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey
      || event.isComposing || event.repeat) return;
    if (event.target instanceof Element && event.target.matches(selectors.composer)) intent(event);
  }

  function onClick(event: MouseEvent) {
    if (!isTrusted(event) || !(event.target instanceof Element)) return;
    const button = event.target.closest('button');
    const root = reader.getRoot();
    if (button && root?.contains(button) && !button.disabled) {
      if (button.matches(selectors.stop)) { lifecycle.stop(); scheduleDeadline(); }
      else if (button.matches(selectors.send) && button.closest('form')?.querySelector(selectors.composer)) intent(event);
      else if (button.matches(selectors.regenerate)) {
        const lastAssistant = root.querySelectorAll(selectors.turn);
        const latest = Array.from(lastAssistant).findLast(turn => turn.getAttribute('data-message-author-role') === 'assistant');
        if (latest && (latest.closest('article') ?? latest).contains(button)) intent(event, true);
      }
    }
    const link = event.target.closest('a[href]');
    if (link instanceof HTMLAnchorElement && !event.ctrlKey && !event.metaKey && !event.shiftKey
      && link.target !== '_blank' && link.origin === win.location.origin
      && link.pathname !== win.location.pathname) {
      lifecycle.interrupt('navigation');
      // The next DOM/URL change will establish a fresh baseline. No old turns
      // can become completions while navigation is pending.
      navigationPending = true;
    }
  }

  function onNavigation() {
    if (!enabled) return;
    lifecycle.interrupt('navigation');
    navigationPending = true;
    queue();
  }

  function onPageHide() { if (enabled) lifecycle.interrupt('navigation'); }

  function attach() {
    shellObserver.observe(doc.body, { childList: true, subtree: true });
    doc.addEventListener('submit', onSubmit, true);
    doc.addEventListener('keydown', onKey, true);
    doc.addEventListener('click', onClick, true);
    win.addEventListener('popstate', onNavigation);
    win.addEventListener('hashchange', onNavigation);
    win.addEventListener('pagehide', onPageHide);
    win.addEventListener('pageshow', onNavigation);
    flush();
  }

  function detach() {
    clearTimeout(timer);
    rootObserver.disconnect();
    shellObserver.disconnect();
    observedRoot = undefined;
    doc.removeEventListener('submit', onSubmit, true);
    doc.removeEventListener('keydown', onKey, true);
    doc.removeEventListener('click', onClick, true);
    win.removeEventListener('popstate', onNavigation);
    win.removeEventListener('hashchange', onNavigation);
    win.removeEventListener('pagehide', onPageHide);
    win.removeEventListener('pageshow', onNavigation);
  }

  return {
    getState: () => lifecycle.getState(),
    setEnabled(value) {
      if (disposed || value === enabled) return;
      enabled = value;
      navigationPending = false;
      lifecycle.setEnabled(value, page());
      if (value) attach(); else detach();
    },
    retry() {
      if (disposed || !enabled) return;
      // Bind a replacement root before retrying; otherwise flush would detect
      // replacement after the fresh baseline and immediately fail it again.
      flush();
      lifecycle.retry(page());
      flush();
    },
    dispose() {
      if (disposed) return;
      lifecycle.setEnabled(false, page());
      enabled = false;
      disposed = true;
      detach();
    },
  };
}
