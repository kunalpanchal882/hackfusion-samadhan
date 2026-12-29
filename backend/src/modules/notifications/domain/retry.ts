import { RETRY_AFTER_MS } from '../../../constants/notifications/delivery.js';

/** When to try again after `failures` failed attempts. Null means stop. */
export function nextAttempt(failures: number, now: Date): Date | null {
  const wait = RETRY_AFTER_MS[failures - 1];
  return wait === undefined ? null : new Date(now.getTime() + wait);
}
