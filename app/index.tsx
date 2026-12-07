import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  phoneLockStatus,
  PhoneLockStatus,
  requestExactAlarmPermission,
  requestOverlayPermission,
} from '../src/phoneLock';
import { useFocusEffect, useRouter } from 'expo-router';
import { useLock } from '../src/LockContext';
import { nextDueAt } from '../src/lockState';
import { cancelReminders, ensureNotificationSetup, scheduleReminders } from '../src/notifications';
import { DEFAULT_SETTINGS, getProofs, getSettings, isToday, saveSettings, Settings } from '../src/storage';
import { Button, Card, colors } from '../src/ui';
import { Capybara } from '../src/components/Capybara';

function fmtTime(t: number | null): string {
  if (t == null) return '—';
  const d = new Date(t);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return isToday(t) ? time : `Tomorrow ${time}`;
}

export default function Home() {
  const router = useRouter();
  const { refresh } = useLock();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [todayCount, setTodayCount] = useState(0);
  const [phoneLock, setPhoneLock] = useState<PhoneLockStatus>(phoneLockStatus);

  const load = useCallback(async () => {
    const [s, proofs] = await Promise.all([getSettings(), getProofs()]);
    setSettings(s);
    setTodayCount(proofs.filter((p) => isToday(p.time)).length);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Re-read permission status when returning from Android settings.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => st === 'active' && setPhoneLock(phoneLockStatus()));
    return () => sub.remove();
  }, []);

  const toggle = async () => {
    if (settings.enabled) {
      const next = { ...settings, enabled: false };
      await saveSettings(next);
      await cancelReminders();
    } else {
      const granted = await ensureNotificationSetup();
      if (!granted) {
        Alert.alert('Notifications needed', 'Allow notifications so the app can remind you to drink water.');
        return;
      }
      const next = { ...settings, enabled: true, startedAt: Date.now() };
      await saveSettings(next);
      await scheduleReminders(next);
    }
    await load();
    await refresh();
  };

  const pct = Math.min(1, todayCount / Math.max(1, settings.dailyGoal));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Capybara mood={todayCount === 0 ? 'thirsty' : pct >= 1 ? 'happy' : 'content'} size={120} />
      </Card>

      <Card>
        <Text style={styles.label}>Today</Text>
        <Text style={styles.big}>
          {todayCount} <Text style={styles.of}>/ {settings.dailyGoal} drinks</Text>
        </Text>
        <View style={styles.barBg}>
          <View style={[styles.barFill, { width: `${pct * 100}%` }]} />
        </View>
        <Button title="＋1  Log a drink" onPress={() => router.push('/log')} style={{ marginTop: 14 }} />
        <Text style={styles.hint}>Drank without a reminder? Give proof to add it to today’s total.</Text>
      </Card>

      <Card>
        <Text style={styles.label}>Reminders</Text>
        <Text style={styles.status}>
          {settings.enabled
            ? `On · every ${settings.intervalMin} min · next at ${fmtTime(nextDueAt(settings, Date.now()))}`
            : 'Off'}
        </Text>
        <Button
          title={settings.enabled ? 'Stop reminders' : 'Start strict reminders'}
          variant={settings.enabled ? 'secondary' : 'primary'}
          onPress={toggle}
          style={{ marginTop: 12 }}
        />
      </Card>

      <Card>
        <Text style={styles.label}>Whole-phone lock</Text>
        {!phoneLock.available ? (
          <Text style={styles.status}>
            Not available in Expo Go. Install a development build (npx expo run:android) to lock the whole phone.
          </Text>
        ) : (
          <>
            <Text style={styles.status}>
              {phoneLock.overlay && phoneLock.exactAlarms
                ? '✅ Active: when a reminder is due, every app is covered until you give proof.'
                : 'Finish setup so reminders can cover every app on the phone:'}
            </Text>
            {!phoneLock.overlay && (
              <Button title="Allow “Display over other apps”" onPress={requestOverlayPermission} style={{ marginTop: 12 }} />
            )}
            {!phoneLock.exactAlarms && (
              <Button
                title="Allow exact alarms (on-time reminders)"
                variant="secondary"
                onPress={requestExactAlarmPermission}
                style={{ marginTop: 10 }}
              />
            )}
          </>
        )}
      </Card>

      <View style={styles.row}>
        <Button title="Settings" variant="secondary" onPress={() => router.push('/settings')} style={styles.flex} />
        <Button title="History" variant="secondary" onPress={() => router.push('/history')} style={styles.flex} />
      </View>

      <Text style={styles.footnote}>
        When a reminder is due the app locks until you send a live photo with water or write a hydration note.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  label: { color: colors.muted, fontWeight: '600', textTransform: 'uppercase', fontSize: 12, letterSpacing: 0.5 },
  big: { fontSize: 40, fontWeight: '800', color: colors.text, marginTop: 4 },
  of: { fontSize: 18, fontWeight: '500', color: colors.muted },
  barBg: { height: 10, backgroundColor: colors.border, borderRadius: 99, marginTop: 10, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.primary },
  status: { fontSize: 16, color: colors.text, marginTop: 6 },
  hint: { color: colors.muted, fontSize: 13, marginTop: 8, textAlign: 'center' },  row: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
  footnote: { color: colors.muted, textAlign: 'center', marginTop: 6 },
});
