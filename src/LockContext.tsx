import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { computeLocked } from './lockState';
import { rescheduleReminders, showStickyLockNotification } from './notifications';
import { phoneLockAvailable, syncPhoneLock } from './phoneLock';
import { fixLegacyInterval } from './storage';

type LockCtx = { ready: boolean; locked: boolean; refresh: () => Promise<void> };

const Ctx = createContext<LockCtx>({ ready: false, locked: false, refresh: async () => {} });

export function LockProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(false);

  const refresh = useCallback(async () => {
    const l = await computeLocked();
    setLocked(l);
    setReady(true);
    // Keep the native whole-phone lock in step (schedule, last proof). No-op in Expo Go.
    await syncPhoneLock();
    // With the native lock, its own ongoing notification replaces this one.
    if (l && !phoneLockAvailable) await showStickyLockNotification().catch(() => {});
  }, []);

  useEffect(() => {
    // Swap a leftover 1-minute test interval for the default, then rebuild the daily reminders
    // from saved settings (idempotent; repairs schedules left by older test builds).
    fixLegacyInterval()
      .catch(() => null)
      .then(() => rescheduleReminders())
      .catch(() => {})
      .finally(refresh);
    // Re-check whenever the app comes back, a reminder arrives, or one is tapped.
    const appSub = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    const recvSub = Notifications.addNotificationReceivedListener(() => refresh());
    const respSub = Notifications.addNotificationResponseReceivedListener(() => refresh());
    // Catch a slot passing while the app is open in the foreground.
    const timer = setInterval(refresh, 30_000);
    return () => {
      appSub.remove();
      recvSub.remove();
      respSub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  return <Ctx.Provider value={{ ready, locked, refresh }}>{children}</Ctx.Provider>;
}

export const useLock = () => useContext(Ctx);
