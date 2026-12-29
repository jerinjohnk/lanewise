// Breathing opacity for skeletons, on the UI thread.
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const Pulse = ({ children }: { children: ReactNode }) => {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.set(withRepeat(withTiming(0.45, { duration: 750 }), -1, true));
    return () => {
      cancelAnimation(opacity);
    };
  }, [opacity]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={animated}>{children}</Animated.View>;
};

export { Pulse };
