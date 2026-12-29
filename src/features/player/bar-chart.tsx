// One bar per game, oldest on the left. The bars rise together when the chart appears
// (one animated view, not one per bar), and dragging a finger across picks a game.
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import type { GestureResponderEvent } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

type Props = {
  series: number[];
  color: string;
  selected: number | null;
  onSelect: (index: number | null) => void;
  // Staggers charts that appear together.
  delay?: number;
  accessibilityLabel: string;
};

const HEIGHT = 76;
const MIN_BAR = 4;

const BarChart = ({ series, color, selected, onSelect, delay = 0, accessibilityLabel }: Props) => {
  const [width, setWidth] = useState(0);
  const rise = useSharedValue(0);
  const max = Math.max(...series, 0.0001);

  useEffect(() => {
    rise.set(withDelay(delay, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })));
  }, [rise, delay]);

  const bars = useAnimatedStyle(() => ({ transform: [{ scaleY: rise.get() }] }));

  const pick = (event: GestureResponderEvent) => {
    if (width <= 0 || series.length === 0) {
      return;
    }
    const ratio = event.nativeEvent.locationX / width;
    const index = Math.min(series.length - 1, Math.max(0, Math.floor(ratio * series.length)));
    if (index !== selected) {
      Haptics.selectionAsync().catch(() => {});
      onSelect(index);
    }
  };
  const release = () => {
    onSelect(null);
  };

  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => {
        setWidth(event.nativeEvent.layout.width);
      }}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={pick}
      onResponderMove={pick}
      onResponderRelease={release}
      onResponderTerminate={release}
    >
      {/* pointerEvents none: touches land on the root, so locationX is measured from it. */}
      <Animated.View style={[styles.bars, bars]} pointerEvents="none">
        {series.map((value, index) => (
          <View
            // A series is positional and never reorders.
            key={index}
            style={[
              styles.bar,
              {
                height: Math.max(MIN_BAR, (value / max) * HEIGHT),
                backgroundColor: color,
                opacity: selected === null || selected === index ? 1 : 0.35,
              },
            ]}
          />
        ))}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { height: HEIGHT, justifyContent: 'flex-end' },
  bars: {
    height: HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    transformOrigin: 'bottom',
  },
  bar: { flex: 1, borderRadius: 3 },
});

export { BarChart };
