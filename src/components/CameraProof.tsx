import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, StyleSheet, Text, View } from 'react-native';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import { Button, colors } from '../ui';

/**
 * Live-capture only: the photo must come from the in-app camera. There is
 * deliberately no gallery/image-picker path.
 */
export function CameraProof({ onProof }: { onProof: (tempUri: string) => Promise<void> }) {
  const [permission, requestPermission] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('front');
  const [camReady, setCamReady] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!permission) return <ActivityIndicator style={{ margin: 24 }} />;

  if (!permission.granted) {
    return (
      <View style={styles.permBox}>
        <Text style={styles.permText}>Photo proof needs camera access.</Text>
        {permission.canAskAgain ? (
          <Button title="Allow camera" onPress={requestPermission} />
        ) : (
          <Button title="Open app settings" onPress={() => Linking.openSettings()} />
        )}
        <Text style={styles.hint}>You can also switch to a hydration note instead.</Text>
      </View>
    );
  }

  const capture = async () => {
    if (!cam.current || !camReady) return;
    setError(null);
    try {
      const pic = await cam.current.takePictureAsync({ quality: 0.6 });
      if (pic?.uri) setShot(pic.uri);
    } catch {
      setError("Couldn't take the photo. Try again.");
    }
  };

  const confirm = async () => {
    if (!shot) return;
    setBusy(true);
    try {
      await onProof(shot);
    } catch {
      setError("Couldn't save the photo. Try again.");
      setBusy(false);
    }
  };

  if (shot) {
    return (
      <View>
        <Image source={{ uri: shot }} style={styles.frame} />
        <Text style={styles.hint}>Make sure you and your water are both visible.</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <View style={styles.row}>
          <Button title="Retake" variant="secondary" onPress={() => setShot(null)} disabled={busy} style={styles.flex} />
          <Button title={busy ? 'Saving…' : 'Use this photo'} onPress={confirm} disabled={busy} style={styles.flex} />
        </View>
      </View>
    );
  }

  return (
    <View>
      <View style={styles.frame}>
        <CameraView
          ref={cam}
          style={StyleSheet.absoluteFill}
          facing={facing}
          onCameraReady={() => setCamReady(true)}
        />
      </View>
      <Text style={styles.hint}>Hold your glass or bottle up so it's in the shot with you.</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.row}>
        <Button
          title="Flip"
          variant="secondary"
          onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
          style={{ flex: 1 }}
        />
        <Button title="📸 Take photo" onPress={capture} disabled={!camReady} style={{ flex: 2 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  flex: { flex: 1 },
  hint: { color: colors.muted, marginTop: 10, textAlign: 'center' },
  error: { color: colors.danger, marginTop: 8, textAlign: 'center' },
  permBox: { gap: 12, paddingVertical: 24 },
  permText: { fontSize: 16, color: colors.text, textAlign: 'center' },
});
