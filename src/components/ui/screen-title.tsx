// The large title at the top of each tab, with an optional control on the right.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

type Props = { title: string; subtitle?: string; right?: ReactNode };

const ScreenTitle = ({ title, subtitle, right }: Props) => (
  <View style={styles.row}>
    <View style={styles.text}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {right}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space.md },
  text: { flex: 1, gap: theme.space.xs },
  title: {
    fontSize: theme.font.display,
    fontFamily: theme.family.display,
    fontWeight: '700',
    color: theme.colors.text,
  },
  subtitle: { fontSize: theme.font.small, color: theme.colors.textMuted },
}));

export { ScreenTitle };
