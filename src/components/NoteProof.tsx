import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, Chip, colors } from '../ui';
import { SOURCES, validateNote } from '../validation';

export function NoteProof({ onProof }: { onProof: (source: string, note: string) => Promise<void> }) {
  const [source, setSource] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const check = validateNote(source, note);

  const submit = async () => {
    if (!check.ok || !source) return;
    setBusy(true);
    try {
      await onProof(source, note.trim());
    } catch {
      setBusy(false);
    }
  };

  return (
    <View>
      <Text style={styles.label}>What did you drink?</Text>
      <View style={styles.chips}>
        {SOURCES.map((s) => (
          <Chip key={s} label={s} selected={source === s} onPress={() => setSource(s)} />
        ))}
      </View>

      <Text style={styles.label}>Describe it</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder='e.g. "Finished a 500ml bottle of water at my desk"'
        placeholderTextColor={colors.muted}
        multiline
        maxLength={300}
        style={styles.input}
      />
      <Text style={[styles.status, { color: check.ok ? colors.success : colors.muted }]}>{check.message}</Text>

      <Button title={busy ? 'Saving…' : 'Submit note'} onPress={submit} disabled={!check.ok || busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: '700', color: colors.text, marginBottom: 8, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  input: {
    minHeight: 100,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: '#fff',
    textAlignVertical: 'top',
  },
  status: { marginVertical: 10 },
});
