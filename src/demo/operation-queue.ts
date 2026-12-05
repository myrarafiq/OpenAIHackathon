/** Keep reset ordered with already accepted demo sends; recover after a failed operation. */
export function createDemoOperations(add: () => Promise<void>, reset: () => Promise<void>, onError: () => void) {
  let pending = Promise.resolve();
  const enqueue = (operation: () => Promise<void>) => {
    pending = pending.then(operation).catch(onError);
    return pending;
  };
  return { send: () => enqueue(add), reset: () => enqueue(reset) };
}
