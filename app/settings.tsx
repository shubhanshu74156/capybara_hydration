import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useLock } from '../src/LockContext';
import { scheduleReminders } from '../src/notifications';
import { DEFAULT_SETTINGS, getSettings, INTERVALS, saveSettings, Settings } from '../src/storage';
import { Button, Card, Chip, colors } from '../src/ui';

function Stepper({ value, onChange, min, max, format }: {
  value: number; onChange: (v: number) => void; min: number; max: number; format?: (v: number) => string;
}) {
  return (
    <View style={styles.stepper}>
      <Button title="−" variant="secondary" onPress={() => onChange(Math.max(min, value - 1))} style={styles.stepBtn} />
      <Text style={styles.stepVal}>{format ? format(value) : value}</Text>
      <Button title="+" variant="secondary" onPress={() => onChange(Math.min(max, value + 1))} style={styles.stepBtn} />
    </View>
  );
}

const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

export default function SettingsScreen() {
  const router = useRouter();
  const { refresh } = useLock();
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    getSettings().then(setS);
  }, []);

  const save = async () => {
    // Restart the clock so changing settings never instantly locks on a past slot.
    const next = { ...s, startedAt: s.enabled ? Date.now() : s.startedAt };
    await saveSettings(next);
    await scheduleReminders(next);
    await refresh();
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card>
        <Text style={styles.label}>Remind me every</Text>
        <View style={styles.chips}>
          {INTERVALS.map((m) => (
            <Chip
              key={m}
              label={`${m} min`}
              selected={s.intervalMin === m}
              onPress={() => setS({ ...s, intervalMin: m })}
            />
          ))}
        </View>
      </Card>

      <Card>
        <Text style={styles.label}>Active hours</Text>
        <Text style={styles.sub}>First reminder</Text>
        <Stepper value={s.startHour} min={0} max={s.endHour} onChange={(v) => setS({ ...s, startHour: v })} format={hourLabel} />
        <Text style={styles.sub}>Last reminder</Text>
        <Stepper value={s.endHour} min={s.startHour} max={23} onChange={(v) => setS({ ...s, endHour: v })} format={hourLabel} />
      </Card>

      <Card>
        <Text style={styles.label}>Daily goal (drinks)</Text>
        <Stepper value={s.dailyGoal} min={1} max={30} onChange={(v) => setS({ ...s, dailyGoal: v })} />
      </Card>

      <Button title="Save" onPress={save} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  label: { fontWeight: '700', color: colors.text, marginBottom: 10, fontSize: 16 },
  sub: { color: colors.muted, marginTop: 6, marginBottom: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: { width: 56, paddingVertical: 8 },
  stepVal: { fontSize: 20, fontWeight: '700', color: colors.text, minWidth: 70, textAlign: 'center' },
});
