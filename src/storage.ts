import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

export type Settings = {
  enabled: boolean;
  /** Minutes between reminders; one of INTERVALS. */
  intervalMin: number;
  startHour: number; // 0-23, first reminder of the day
  endHour: number; // 0-23, last reminder of the day
  dailyGoal: number; // number of drinks per day
  /** When reminders were (re)started; slots before this never lock. */
  startedAt: number;
};

export const INTERVALS = [30, 45, 60, 90, 120];

export const DEFAULT_SETTINGS: Settings = {
  enabled: false,
  intervalMin: 60,
  startHour: 8,
  endHour: 22,
  dailyGoal: 8,
  startedAt: 0,
};

/** `manual`: logged from the home screen without a reminder (an early drink). */
export type NewProof =
  | { type: 'photo'; uri: string; manual?: boolean }
  | { type: 'note'; source: string; note: string; manual?: boolean };

export type Proof = NewProof & { id: string; time: number };

const KEYS = {
  settings: 'hl.settings',
  lastSatisfiedAt: 'hl.lastSatisfiedAt',
  proofs: 'hl.proofs',
};

async function readJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

const validInterval = (m: unknown) => typeof m === 'number' && INTERVALS.includes(m);

export async function getSettings(): Promise<Settings> {
  const stored = await readJSON<Partial<Settings>>(KEYS.settings, {});
  const s = { ...DEFAULT_SETTINGS, ...stored };
  return validInterval(s.intervalMin) ? s : { ...s, intervalMin: DEFAULT_SETTINGS.intervalMin };
}

/**
 * Older test builds could save a 1-minute interval. If one is stored, replace it with the
 * default, restart the clock, and return the new settings so reminders can be rescheduled.
 */
export async function fixLegacyInterval(): Promise<Settings | null> {
  const stored = await readJSON<Partial<Settings>>(KEYS.settings, {});
  if (stored.intervalMin == null || validInterval(stored.intervalMin)) return null;
  const fixed: Settings = {
    ...DEFAULT_SETTINGS,
    ...stored,
    intervalMin: DEFAULT_SETTINGS.intervalMin,
    startedAt: stored.enabled ? Date.now() : (stored.startedAt ?? 0),
  };
  await saveSettings(fixed);
  return fixed;
}

export async function saveSettings(s: Settings): Promise<void> {
  await AsyncStorage.setItem(KEYS.settings, JSON.stringify(s));
}

export async function getLastSatisfiedAt(): Promise<number> {
  return readJSON<number>(KEYS.lastSatisfiedAt, 0);
}

export async function setLastSatisfiedAt(t: number): Promise<void> {
  await AsyncStorage.setItem(KEYS.lastSatisfiedAt, JSON.stringify(t));
}

export async function getProofs(): Promise<Proof[]> {
  return readJSON<Proof[]>(KEYS.proofs, []);
}

export async function addProof(p: NewProof): Promise<Proof> {
  const proof: Proof = { ...p, id: String(Date.now()), time: Date.now() };
  const all = await getProofs();
  await AsyncStorage.setItem(KEYS.proofs, JSON.stringify([proof, ...all]));
  return proof;
}

/** Copies a freshly captured camera photo out of the cache into permanent app storage. */
export async function savePhoto(tempUri: string): Promise<string> {
  const dir = new Directory(Paths.document, 'proofs');
  if (!dir.exists) dir.create({ intermediates: true });
  const dest = new File(dir, `${Date.now()}.jpg`);
  new File(tempUri).copy(dest);
  return dest.uri;
}

export function isToday(t: number, now = Date.now()): boolean {
  return new Date(t).toDateString() === new Date(now).toDateString();
}
