import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import '../src/notifications'; // registers the foreground notification handler
import { LockProvider, useLock } from '../src/LockContext';
import { colors } from '../src/ui';

function LockGate() {
  const { ready, locked } = useLock();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    const onLock = segments[0] === 'lock';
    if (locked && !onLock) router.replace('/lock');
    else if (!locked && onLock) router.replace('/');
  }, [ready, locked, segments, router]);

  return null;
}

export default function RootLayout() {
  return (
    <LockProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Capybara Hydration' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="history" options={{ title: 'History' }} />
        <Stack.Screen name="log" options={{ title: 'Log a drink' }} />
        <Stack.Screen
          name="lock"
          options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }}
        />
      </Stack>
      <LockGate />
    </LockProvider>
  );
}
