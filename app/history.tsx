import { useCallback, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getProofs, Proof } from '../src/storage';
import { Card, colors } from '../src/ui';

export default function History() {
  const [proofs, setProofs] = useState<Proof[]>([]);

  useFocusEffect(
    useCallback(() => {
      getProofs().then(setProofs);
    }, []),
  );

  return (
    <FlatList
      data={proofs}
      keyExtractor={(p) => p.id}
      contentContainerStyle={styles.content}
      ListEmptyComponent={<Text style={styles.empty}>No proofs yet. Your first reminder will show up here.</Text>}
      renderItem={({ item }) => (
        <Card style={styles.item}>
          {item.type === 'photo' ? (
            <Image source={{ uri: item.uri }} style={styles.thumb} />
          ) : (
            <View style={[styles.thumb, styles.noteThumb]}>
              <Text style={{ fontSize: 28 }}>✍️</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.time}>
              {new Date(item.time).toLocaleString()}
              {item.manual ? '  ·  🥤 Logged early' : ''}
            </Text>
            {item.type === 'photo' ? (
              <Text style={styles.body}>Live photo proof</Text>
            ) : (
              <>
                <Text style={styles.source}>{item.source}</Text>
                <Text style={styles.body}>{item.note}</Text>
              </>
            )}
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 10 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
  item: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: colors.border },
  noteThumb: { alignItems: 'center', justifyContent: 'center' },
  time: { color: colors.muted, fontSize: 12 },
  source: { fontWeight: '700', color: colors.text, marginTop: 2 },
  body: { color: colors.text, marginTop: 2 },
});
