// Pick the server to search and browse. Shown as a sheet over whichever tab opened it.
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/components/ui/icon';
import { PLATFORMS } from '@/lib/platforms';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { usePlatform, usePlayerActions } from '@/store/hooks';
import { COLUMN, MIN_TOUCH } from '@/theme/tokens';

const RegionScreen = () => {
  const router = useRouter();
  const { theme } = useUnistyles();
  const platform = usePlatform();
  const { platformChosen } = usePlayerActions();

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      {PLATFORMS.map((option, index) => {
        const selected = option.id === platform;
        return (
          <Pressable
            key={option.id}
            testID={testIdFor(TEST_IDS.region.item, index)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.name}
            onPress={() => {
              platformChosen(option.id);
              router.back();
            }}
            style={styles.row}
          >
            <Text style={styles.short}>{option.short}</Text>
            <Text style={styles.name}>{option.name}</Text>
            {selected ? <Icon name="check" color={theme.colors.accent} /> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    ...COLUMN,
    padding: theme.space.md,
    paddingBottom: theme.space.xl,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    minHeight: MIN_TOUCH + 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  short: {
    width: 52,
    fontSize: theme.font.small,
    fontWeight: '800',
    color: theme.colors.textMuted,
  },
  name: { flex: 1, fontSize: theme.font.body, color: theme.colors.text },
}));

export { RegionScreen };
