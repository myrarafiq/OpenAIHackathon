import { isRehearsalRequest } from '../contracts/rehearsal';
import { registerRehearsalTransport } from './rehearsal-transport';
import { handleRequest } from './handler';

// Register synchronously at worker startup. This foundation has no activity
// writes; storage hydration and serialized writes arrive with accounting.
chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || isRehearsalRequest(message)) return false;
  sendResponse(handleRequest(message));
  return false;
});

registerRehearsalTransport();
