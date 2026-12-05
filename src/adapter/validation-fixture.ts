import { mountAdapterValidation } from './validation-panel';

const style = document.createElement('style');
style.textContent = `body { font: 15px/1.5 system-ui, sans-serif; margin: 24px; padding-right: 390px; }
  button, textarea { font: inherit; margin: 6px; padding: 8px; } textarea { display: block; width: 95%; }
  article { border: 1px solid #ccc; padding: 12px; margin: 12px 0; }`;
document.head.append(style);
const host = document.createElement('div');
document.body.append(host);
mountAdapterValidation(host.attachShadow({ mode: 'open' }));
let sequence = 0;
let active: HTMLElement | undefined;

function wire() {
  const form = document.querySelector('form')!;
  const turns = document.getElementById('turns')!;
  function settle(interrupted: boolean) {
    if (!active) return;
    active.querySelector('[data-message-author-role]')?.removeAttribute('data-is-streaming');
    const copy = document.createElement('button');
    copy.type = 'button'; copy.dataset.testid = 'copy-turn-action-button';
    copy.textContent = interrupted ? 'Fixture copy after stop' : 'Fixture copy after completion';
    active.append(copy);
    form.querySelector('[aria-label="Stop generating"]')?.remove();
    active = undefined;
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (active) return;
    sequence++;
    const userArticle = document.createElement('article');
    const user = document.createElement('div');
    user.dataset.messageAuthorRole = 'user'; user.dataset.messageId = `fixture-user-${sequence}`;
    user.textContent = 'Synthetic user turn (input was not read).';
    userArticle.append(user);
    const answer = document.createElement('article');
    const body = document.createElement('div');
    body.dataset.messageAuthorRole = 'assistant'; body.dataset.messageId = `fixture-answer-${sequence}`;
    body.dataset.isStreaming = 'true'; body.textContent = 'Synthetic answer.';
    answer.append(body);
    turns.append(userArticle, answer);
    active = answer;
    const stop = document.createElement('button');
    stop.type = 'button'; stop.setAttribute('aria-label', 'Stop generating'); stop.textContent = 'Stop fixture generation';
    stop.addEventListener('click', () => settle(true));
    form.append(stop);
  });
  document.getElementById('finish')!.onclick = () => settle(false);
}
wire();
document.getElementById('replace')!.onclick = () => {
  active = undefined;
  const current = document.querySelector('main')!;
  const replacement = current.cloneNode(true) as HTMLElement;
  replacement.querySelector('#turns')!.replaceChildren();
  replacement.querySelector('[aria-label="Stop generating"]')?.remove();
  current.replaceWith(replacement);
  wire();
};
