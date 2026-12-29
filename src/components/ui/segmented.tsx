// Segmented control with a pill that slides to the chosen option on a spring.
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { testIdFor } from '@/lib/test-ids';
import { MIN_TOUCH } from '@/theme/tokens';

type Option<K extends string> = { key: K; label: string };

type Props<K extends string> = {
  options: readonly Option<K>[];
  value: K;
  onChange: (key: K) => void;
  testID: string;
};

const SPRING = { damping: 22, stiffness: 260, mass: 0.7 };
const INSET = 3;

const Segmented = <K extends string>({ options, value, onChange, testID }: Props<K>) => {
  const count = options.length;
  const index = Math.max(
    0,
    options.findIndex((o) => o.key === value),
  );
  const trackWidth = useSharedValue(0);
  const position = useSharedValue(index);

  useEffect(() => {
    position.set(withSpring(index, SPRING));
  }, [index, position]);

  const pill = useAnimatedStyle(() => {
    const slot = (trackWidth.get() - INSET * 2) / count;
    return {
      width: slot,
      // Hidden until measured, so it never flashes at the wrong size.
      opacity: trackWidth.get() > 0 ? 1 : 0,
      transform: [{ translateX: position.get() * slot }],
    };
  });

  return (
    <View
      style={styles.track}
      accessibilityRole="tablist"
      onLayout={(event) => {
        trackWidth.set(event.nativeEvent.layout.width);
      }}
    >
      <Animated.View style={[styles.pill, pill]} />
      {options.map((option, i) => {
        const selected = option.key === value;
        return (
          <Pressable
            key={option.key}
            testID={testIdFor(testID, i)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            onPress={() => {
              if (!selected) {
                Haptics.selectionAsync().catch(() => {});
                onChange(option.key);
              }
            }}
            style={styles.option}
          >
            <Text style={selected ? styles.labelSelected : styles.label} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  track: {
    flexDirection: 'row',
    padding: INSET,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.raised,
  },
  pill: {
    position: 'absolute',
    top: INSET,
    bottom: INSET,
    left: INSET,
    borderRadius: theme.radius.md - INSET,
    backgroundColor: theme.colors.surface,
  },
  option: {
    flex: 1,
    minHeight: MIN_TOUCH - INSET * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: theme.font.small, fontWeight: '600', color: theme.colors.textMuted },
  labelSelected: { fontSize: theme.font.small, fontWeight: '700', color: theme.colors.text },
}));

export { Segmented };
