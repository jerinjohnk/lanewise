// One stat for both teams: two bars growing out from the centre, sized by each team's
// share. All bars on the screen follow one shared progress value, so they fill together.
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { compact } from '@/lib/format';

type Props = { label: string; blue: number; red: number; progress: SharedValue<number> };

const CompareBar = ({ label, blue, red, progress }: Props) => {
  const total = blue + red;
  const blueShare = total > 0 ? blue / total : 0.5;
  const redShare = 1 - blueShare;

  // Laid out once at their final width and revealed with a scale: no layout per frame.
  const blueFill = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));
  const redFill = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.get() }] }));

  return (
    <View
      style={styles.root}
      accessible
      accessibilityLabel={`${label}: ${compact(blue)} – ${compact(red)}`}
    >
      <View style={styles.head}>
        <Text style={blue >= red ? styles.valueLead : styles.value}>{compact(blue)}</Text>
        <Text style={styles.label}>{label}</Text>
        <Text style={[red >= blue ? styles.valueLead : styles.value, styles.right]}>
          {compact(red)}
        </Text>
      </View>
      <View style={styles.tracks}>
        <View style={styles.trackLeft}>
          <Animated.View style={[styles.blue, { width: `${blueShare * 100}%` }, blueFill]} />
        </View>
        <View style={styles.trackRight}>
          <Animated.View style={[styles.red, { width: `${redShare * 100}%` }, redFill]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { gap: theme.space.xs },
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  label: { fontSize: theme.font.small, color: theme.colors.textMuted },
  value: {
    minWidth: 56,
    fontSize: theme.font.body,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    color: theme.colors.textMuted,
  },
  valueLead: {
    minWidth: 56,
    fontSize: theme.font.body,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: theme.colors.text,
  },
  right: { textAlign: 'right' },
  tracks: { flexDirection: 'row', gap: 4 },
  trackLeft: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    alignItems: 'flex-end',
    backgroundColor: theme.colors.raised,
  },
  trackRight: { flex: 1, height: 6, borderRadius: 3, backgroundColor: theme.colors.raised },
  blue: {
    height: 6,
    borderRadius: 3,
    transformOrigin: 'right',
    backgroundColor: theme.colors.win,
  },
  red: {
    height: 6,
    borderRadius: 3,
    transformOrigin: 'left',
    backgroundColor: theme.colors.loss,
  },
}));

export { CompareBar };
