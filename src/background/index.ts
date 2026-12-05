import { handleRequest } from './handler';

// Register synchronously at worker startup. This foundation has no activity
// writes; storage hydration and serialized writes arrive with accounting.
chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return false;
  sendResponse(handleRequest(message));
  return false;
});
