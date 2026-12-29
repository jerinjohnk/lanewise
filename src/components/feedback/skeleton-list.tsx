// First load only (`isPending`), in the shape of the real rows so nothing jumps when the
// data arrives. Never shown for a background refresh.
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

const ROWS = [0, 1, 2, 3, 4, 5];

const SkeletonList = () => {
  const { t } = useTranslation();
  return (
    // A scroll view so the navigator can inset it below a translucent header.
    <ScrollView
      style={styles.root}
      contentInsetAdjustmentBehavior="automatic"
      scrollEnabled={false}
      accessibilityLabel={t('status.loading')}
      accessibilityRole="progressbar"
    >
      {ROWS.map((row) => (
        <View key={row} style={styles.row}>
          <View style={styles.thumb} />
          <View style={styles.lines}>
            <View style={styles.line} />
            <View style={styles.lineShort} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  row: { flexDirection: 'row', gap: theme.space.md, padding: theme.space.md },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface,
  },
  lines: { flex: 1, justifyContent: 'center', gap: theme.space.sm },
  line: { height: 14, borderRadius: theme.radius.sm, backgroundColor: theme.colors.surface },
  lineShort: {
    height: 12,
    width: '40%',
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surface,
  },
}));

export { SkeletonList };
