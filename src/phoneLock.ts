import { LockOverlay } from '../modules/lock-overlay';
import { getLastSatisfiedAt, getSettings } from './storage';

export const phoneLockAvailable = LockOverlay != null;

/** Pushes the current schedule and last proof time to the native whole-phone lock. */
export async function syncPhoneLock(): Promise<void> {
  if (!LockOverlay) return;
  const [s, last] = await Promise.all([getSettings(), getLastSatisfiedAt()]);
  try {
    LockOverlay.configure(s.enabled, s.intervalMin, s.startHour, s.endHour, s.startedAt, last);
  } catch (e) {
    console.warn('Phone lock sync failed', e);
  }
}

export type PhoneLockStatus = { available: boolean; overlay: boolean; exactAlarms: boolean };

export function phoneLockStatus(): PhoneLockStatus {
  if (!LockOverlay) return { available: false, overlay: false, exactAlarms: false };
  return {
    available: true,
    overlay: LockOverlay.canDrawOverlays(),
    exactAlarms: LockOverlay.canScheduleExactAlarms(),
  };
}

export const requestOverlayPermission = () => LockOverlay?.requestOverlayPermission();
export const requestExactAlarmPermission = () => LockOverlay?.requestExactAlarmPermission();
