import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Capybara } from '../src/components/Capybara';
import { CameraProof } from '../src/components/CameraProof';
import { NoteProof } from '../src/components/NoteProof';
import { addProof, NewProof, savePhoto } from '../src/storage';
import { Chip, colors } from '../src/ui';

/**
 * Log a drink without a reminder: needs the same proof and counts +1 toward today's goal.
 * It doesn't touch the reminder schedule or the lock; the next reminder still comes as usual.
 */
export default function LogDrink() {
  const router = useRouter();
  const [mode, setMode] = useState<'photo' | 'note'>('photo');

  const finish = async (proof: NewProof) => {
    await addProof({ ...proof, manual: true });
    Alert.alert(
      '+1 drink logged! 🎉',
      'Capy is proud of you. It counts toward today’s goal.',
      [{ text: 'Yay', onPress: () => router.back() }],
      { cancelable: false },
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Capybara
          mood="content"
          size={130}
          layout="column"
          message="Drinking without a reminder? Show me and I'll count it!"
          style={styles.capy}
        />
        <Text style={styles.subtitle}>
          Give proof to add +1 to today’s total. Your reminders stay on schedule.
        </Text>

        <View style={styles.tabs}>
          <Chip label="📸 Live photo" selected={mode === 'photo'} onPress={() => setMode('photo')} />
          <Chip label="✍️ Write a note" selected={mode === 'note'} onPress={() => setMode('note')} />
        </View>

        {mode === 'photo' ? (
          <CameraProof
            onProof={async (tempUri) => {
              const uri = await savePhoto(tempUri);
              await finish({ type: 'photo', uri });
            }}
          />
        ) : (
          <NoteProof onProof={(source, note) => finish({ type: 'note', source, note })} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40 },
  capy: { marginBottom: 10 },
  subtitle: { color: colors.muted, textAlign: 'center', marginBottom: 16, fontSize: 15 },
  tabs: { flexDirection: 'row', justifyContent: 'center', marginBottom: 12 },
});
