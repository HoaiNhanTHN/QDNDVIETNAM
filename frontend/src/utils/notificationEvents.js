const notificationEventTarget = new EventTarget();

export const NOTIFICATION_MUTATED = 'notification:mutated';

export function emitNotificationMutated() {
  notificationEventTarget.dispatchEvent(new Event(NOTIFICATION_MUTATED));
}

export function subscribeNotificationMutations(handler) {
  if (typeof handler !== 'function') {
    return () => {};
  }
  notificationEventTarget.addEventListener(NOTIFICATION_MUTATED, handler);
  return () => notificationEventTarget.removeEventListener(NOTIFICATION_MUTATED, handler);
}
