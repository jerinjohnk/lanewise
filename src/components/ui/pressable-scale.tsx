// A press that answers under the finger: the content sinks a little on touch-down and
// springs back on release. The animation runs on the UI thread, so it stays smooth while
// JS is busy opening the next screen.
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable } from 'react-native';
import type { AccessibilityRole, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

type Props = {
  children: ReactNode;
  onPress?: () => void;
  onPressIn?: () => void;
  // Layout of the pressable itself (padding, row direction…).
  style?: StyleProp<ViewStyle>;
  // Layout of the animated wrapper in its parent (flex, width…). A plain object.
  outerStyle?: ViewStyle;
  haptic?: boolean;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: { selected?: boolean; disabled?: boolean };
  hitSlop?: number;
};

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 };
const PRESSED_SCALE = 0.97;

const PressableScale = ({
  children,
  onPress,
  onPressIn,
  style,
  outerStyle,
  haptic = false,
  disabled,
  testID,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
  hitSlop,
}: Props) => {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={[outerStyle, animated]}>
      <Pressable
        testID={testID}
        disabled={disabled}
        hitSlop={hitSlop}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={accessibilityState}
        onPressIn={() => {
          scale.set(withSpring(PRESSED_SCALE, SPRING));
          onPressIn?.();
        }}
        onPressOut={() => {
          scale.set(withSpring(1, SPRING));
        }}
        onPress={() => {
          if (haptic) {
            // Fire and forget: a device without a haptic engine rejects, and that is fine.
            Haptics.selectionAsync().catch(() => {});
          }
          onPress?.();
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
};

export { PressableScale };
