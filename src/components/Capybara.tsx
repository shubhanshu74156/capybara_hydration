import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '../ui';

export type CapyMood = 'thirsty' | 'content' | 'happy';

const LINES: Record<CapyMood, string[]> = {
  thirsty: [
    'Psst… a sip of water? 🥺',
    "My throat's dry. Yours too?",
    "Let's drink together! I'll go first.",
    'Capybaras love water. Just saying. 🌊',
  ],
  content: [
    'Nice sip! Keep it flowing 🌊',
    "We're getting there, buddy.",
    'Water break buddy reporting in!',
    'Hydrated capy = happy capy.',
  ],
  happy: [
    "Goal reached! We're so hydrated ✨",
    'Chill mode: activated 🍊',
    'Best hydration day ever!',
    'I could nap in a hot spring now.',
  ],
};

const FUR = '#B98256';
const FUR_DARK = '#8B5A3C';
const SNOUT = '#9A6440';
const INK = '#2B1B12';

type Props = {
  mood: CapyMood;
  /** Width of the capybara drawing in px. */
  size?: number;
  /** Line shown first; tapping cycles through mood lines afterwards. */
  message?: string;
  /** 'row' puts the speech bubble to the right, 'column' below. */
  layout?: 'row' | 'column';
  style?: ViewStyle;
};

export function Capybara({ mood, size = 130, message, layout = 'row', style }: Props) {
  const k = size / 200;
  const u = (n: number) => n * k;

  const lines = useMemo(() => (message ? [message, ...LINES[mood]] : LINES[mood]), [message, mood]);
  const [lineIdx, setLineIdx] = useState(0);
  useEffect(() => setLineIdx(0), [lines]);

  // Idle breathing / bouncing.
  const breath = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const dur = mood === 'happy' ? 550 : mood === 'thirsty' ? 1800 : 1300;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breath, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, breath]);

  // Random blinking.
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        Animated.sequence([
          Animated.timing(blink, { toValue: 0.1, duration: 70, useNativeDriver: true }),
          Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver: true }),
        ]).start(schedule);
      }, 2200 + Math.random() * 3000);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [blink]);

  // Tap: hop + wiggle.
  const hop = useRef(new Animated.Value(0)).current;
  const onTap = () => {
    setLineIdx((i) => (i + 1) % lines.length);
    hop.setValue(0);
    Animated.sequence([
      Animated.timing(hop, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(hop, { toValue: 0, friction: 3.5, tension: 120, useNativeDriver: true }),
    ]).start();
  };

  // Speech bubble fades in on every new line.
  const bubble = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    bubble.setValue(0);
    Animated.timing(bubble, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [lineIdx, lines, bubble]);

  const amp = mood === 'happy' ? 6 : 2.5;
  const translateY = Animated.add(
    breath.interpolate({ inputRange: [0, 1], outputRange: [0, -u(amp)] }),
    hop.interpolate({ inputRange: [0, 1], outputRange: [0, -u(28)] }),
  );
  const rotate = hop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-7deg'] });
  const scaleX = breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.015] });

  const box = (left: number, top: number, w: number, h: number, extra?: ViewStyle): ViewStyle => ({
    position: 'absolute',
    left: u(left),
    top: u(top),
    width: u(w),
    height: u(h),
    borderRadius: u(Math.min(w, h) / 2),
    ...extra,
  });

  const eye = (cx: number) => {
    if (mood === 'happy') {
      // Closed "∩" eyes: a ring with two borders drawn, rotated 45°.
      return (
        <View
          key={cx}
          style={box(cx - 8, 46, 16, 16, {
            borderWidth: u(3.5),
            borderColor: 'transparent',
            borderTopColor: INK,
            borderLeftColor: INK,
            transform: [{ rotate: '45deg' }],
          })}
        />
      );
    }
    const h = mood === 'thirsty' ? 6 : 13;
    return (
      <Animated.View
        key={cx}
        style={[box(cx - 6, 52 - h / 2, 12, h, { backgroundColor: INK }), { transform: [{ scaleY: blink }] }]}
      >
        {mood === 'content' && <View style={box(6.5, 2, 4, 4, { backgroundColor: '#fff' })} />}
      </Animated.View>
    );
  };

  const capy = (
    <Pressable
      onPress={onTap}
      accessibilityRole="button"
      accessibilityLabel={`Capy the capybara says: ${lines[lineIdx]}. Tap to hear more.`}
      hitSlop={8}
    >
      <Animated.View style={{ width: u(200), height: u(175), transform: [{ translateY }, { rotate }] }}>
        {/* legs peek out under the body */}
        <View style={box(48, 150, 32, 20, { backgroundColor: FUR_DARK })} />
        <View style={box(120, 150, 32, 20, { backgroundColor: FUR_DARK })} />
        {/* body */}
        <Animated.View
          style={[box(18, 78, 164, 82, { backgroundColor: FUR, borderRadius: u(42) }), { transform: [{ scaleX }] }]}
        />
        {/* ears */}
        <View style={box(50, 18, 24, 20, { backgroundColor: FUR_DARK })} />
        <View style={box(126, 18, 24, 20, { backgroundColor: FUR_DARK })} />
        {/* head */}
        <View style={box(42, 24, 116, 92, { backgroundColor: FUR, borderRadius: u(42) })} />
        {/* eyes */}
        {eye(72)}
        {eye(128)}
        {/* blush when happy */}
        {mood === 'happy' && (
          <>
            <View style={box(52, 66, 16, 9, { backgroundColor: '#F4A3A3', opacity: 0.75 })} />
            <View style={box(132, 66, 16, 9, { backgroundColor: '#F4A3A3', opacity: 0.75 })} />
          </>
        )}
        {/* snout */}
        <View style={box(66, 64, 68, 44, { backgroundColor: SNOUT, borderRadius: u(22) })} />
        <View style={box(85, 73, 9, 6, { backgroundColor: INK })} />
        <View style={box(106, 73, 9, 6, { backgroundColor: INK })} />
        {/* mouth */}
        {mood === 'thirsty' ? (
          <View style={box(94, 88, 12, 10, { borderWidth: u(2.5), borderColor: INK })} />
        ) : (
          <View
            style={box(90, 82, 20, 14, {
              borderBottomWidth: u(3),
              borderColor: INK,
              borderRadius: u(10),
            })}
          />
        )}
        {/* accessories */}
        {mood === 'happy' && (
          <>
            <View style={box(86, 2, 28, 26, { backgroundColor: '#F59E0B' })} />
            <View style={box(101, -3, 13, 8, { backgroundColor: '#22A04B', transform: [{ rotate: '-25deg' }] })} />
          </>
        )}
        {mood === 'thirsty' && <Text style={[styles.sweat, { left: u(156), top: u(26), fontSize: u(26) }]}>💧</Text>}
      </Animated.View>
    </Pressable>
  );

  const row = layout === 'row';
  const bubbleEl = (
    <Animated.View
      style={[
        styles.bubble,
        row ? styles.bubbleRow : styles.bubbleColumn,
        {
          opacity: bubble,
          transform: [{ scale: bubble.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
        },
      ]}
    >
      <View style={[styles.tail, row ? styles.tailLeft : styles.tailTop]} />
      <Text style={styles.bubbleText}>{lines[lineIdx]}</Text>
    </Animated.View>
  );

  return (
    <View style={[row ? styles.row : styles.column, style]}>
      {capy}
      {bubbleEl}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  column: { alignItems: 'center', gap: 12 },
  sweat: { position: 'absolute' },
  bubble: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  bubbleRow: { flex: 1 },
  bubbleColumn: { maxWidth: 280 },
  bubbleText: { color: colors.text, fontSize: 15, fontWeight: '600', lineHeight: 20 },
  tail: {
    position: 'absolute',
    width: 12,
    height: 12,
    backgroundColor: '#fff',
    borderColor: colors.border,
    transform: [{ rotate: '45deg' }],
  },
  tailLeft: { left: -7, top: '50%', marginTop: -6, borderLeftWidth: 1.5, borderBottomWidth: 1.5 },
  tailTop: { top: -7, left: '50%', marginLeft: -6, borderLeftWidth: 1.5, borderTopWidth: 1.5 },
});
