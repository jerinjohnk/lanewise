// Shows the chosen server and opens the picker.
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { platformShort } from '@/lib/platforms';
import { usePlatform } from '@/store/hooks';
import { MIN_TOUCH } from '@/theme/tokens';

import { Icon } from './icon';
import { PressableScale } from './pressable-scale';

const RegionChip = ({ testID }: { testID?: string }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const platform = usePlatform();
  const { theme } = useUnistyles();
  const short = platformShort(platform);
  return (
    <PressableScale
      testID={testID}
      haptic
      accessibilityLabel={t('region.change', { region: short })}
      onPress={() => {
        router.push('/region');
      }}
      style={styles.chip}
    >
      <Icon name="globe" size={16} color={theme.colors.accent} />
      <Text style={styles.label}>{short}</Text>
    </PressableScale>
  );
};

const styles = StyleSheet.create((theme) => ({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.xs,
    minHeight: MIN_TOUCH,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.raised,
  },
  label: { fontSize: theme.font.small, fontWeight: '700', color: theme.colors.text },
}));

export { RegionChip };
