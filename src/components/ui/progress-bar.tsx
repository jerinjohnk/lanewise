// A thin bar that fills to its value when it first appears. The fill is laid out once at
// its final width and revealed with a scale, so the animation never touches layout. A
// row reused by a list for another item just shows the new width: no replay mid-scroll.
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

type Props = { value: number; color: string; height?: number };

const ProgressBar = ({ value, color, height = 6 }: Props) => {
  const clamped = Math.min(1, Math.max(0, value));
  const reveal = useSharedValue(0);

  useEffect(() => {
    reveal.set(withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [reveal]);

  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: reveal.get() }] }));

  return (
    <View style={styles.track(height)}>
      <Animated.View
        style={[
          { height, width: `${clamped * 100}%`, backgroundColor: color, transformOrigin: 'left' },
          fill,
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  track: (height: number) => ({
    height,
    borderRadius: height / 2,
    overflow: 'hidden',
    backgroundColor: theme.colors.raised,
  }),
}));

export { ProgressBar };
