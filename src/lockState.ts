import { getLastSatisfiedAt, getSettings, setLastSatisfiedAt, Settings } from './storage';

/** Minutes-after-midnight for every reminder of the day. */
export function slotMinutes(s: Settings): number[] {
  const out: number[] = [];
  for (let m = s.startHour * 60; m <= s.endHour * 60; m += s.intervalMin) out.push(m);
  return out;
}

function slotTime(now: number, dayOffset: number, minutes: number): number {
  const d = new Date(now);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(0, minutes, 0, 0);
  return d.getTime();
}

/** Most recent reminder time at or before `now`, or null if none applies. */
export function lastDueAt(s: Settings, now: number): number | null {
  if (!s.enabled) return null;
  const mins = slotMinutes(s);
  for (const dayOffset of [0, -1]) {
    for (let i = mins.length - 1; i >= 0; i--) {
      const t = slotTime(now, dayOffset, mins[i]);
      if (t <= now) return t;
    }
  }
  return null;
}

/** Next upcoming reminder time after `now`, or null if reminders are off. */
export function nextDueAt(s: Settings, now: number): number | null {
  if (!s.enabled) return null;
  const mins = slotMinutes(s);
  for (const dayOffset of [0, 1]) {
    for (const m of mins) {
      const t = slotTime(now, dayOffset, m);
      if (t > now) return t;
    }
  }
  return null;
}

/**
 * Locked when a reminder has come due since the last proof (and since reminders were started).
 * Derived from the clock, so it holds even if the user never taps the notification.
 */
export async function computeLocked(now = Date.now()): Promise<boolean> {
  const s = await getSettings();
  const due = lastDueAt(s, now);
  if (due == null) return false;
  const last = await getLastSatisfiedAt();
  return due > Math.max(last, s.startedAt);
}

export async function markSatisfied(): Promise<void> {
  await setLastSatisfiedAt(Date.now());
}
