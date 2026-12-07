import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Capybara } from '../src/components/Capybara';
import { CameraProof } from '../src/components/CameraProof';
import { NoteProof } from '../src/components/NoteProof';
import { useLock } from '../src/LockContext';
import { markSatisfied } from '../src/lockState';
import { clearPresentedReminders } from '../src/notifications';
import { addProof, NewProof, savePhoto } from '../src/storage';
import { Chip, colors } from '../src/ui';

export default function LockScreen() {
  const { refresh } = useLock();
  const [mode, setMode] = useState<'photo' | 'note'>('photo');

  // Swallow the hardware back button: the only way out is proof.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  const finish = async (proof: NewProof) => {
    await addProof(proof);
    await markSatisfied();
    await clearPresentedReminders().catch(() => {});
    await refresh(); // flips `locked` off, LockGate routes back home
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Capybara
            mood="thirsty"
            size={150}
            layout="column"
            message="Drink first, then show me! I'll wait right here."
            style={styles.capy}
          />
          <Text style={styles.title}>Hydration check</Text>
          <Text style={styles.subtitle}>
            Drink some water, then prove it. You can't use the app until you do.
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  capy: { marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { color: colors.muted, textAlign: 'center', marginTop: 6, marginBottom: 18, fontSize: 15 },
  tabs: { flexDirection: 'row', justifyContent: 'center', marginBottom: 12 },
});
