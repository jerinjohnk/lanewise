import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/components/ui/icon';
import { LegalNotice } from '@/components/ui/legal-notice';
import { PressableScale } from '@/components/ui/pressable-scale';
import { ScreenTitle } from '@/components/ui/screen-title';
import { Segmented } from '@/components/ui/segmented';
import { PLATFORMS } from '@/lib/platforms';
import { TEST_IDS } from '@/lib/test-ids';
import { usePlatform, useSettingsActions, useThemeChoice } from '@/store/hooks';
import { COLUMN, MIN_TOUCH } from '@/theme/tokens';

const THEMES = ['system', 'light', 'dark'] as const;

const SettingsScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const themeChoice = useThemeChoice();
  const { themeChosen } = useSettingsActions();
  const platform = usePlatform();
  const region = PLATFORMS.find((p) => p.id === platform)?.name ?? platform;

  const options = THEMES.map((key) => ({ key, label: t(`settings.themeOption.${key}`) }));

  return (
    <ScrollView
      testID={TEST_IDS.settings.screen}
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      <ScreenTitle title={t('settings.title')} />

      <View style={styles.group}>
        <Text style={styles.label}>{t('settings.theme')}</Text>
        <Segmented
          options={options}
          value={themeChoice}
          onChange={themeChosen}
          testID={TEST_IDS.settings.themeSegment}
        />
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>{t('settings.region')}</Text>
        <PressableScale
          testID={TEST_IDS.settings.regionButton}
          haptic
          accessibilityLabel={t('region.change', { region })}
          onPress={() => {
            router.push('/region');
          }}
          style={styles.row}
        >
          <Text style={styles.rowText}>{region}</Text>
          <Icon name="chevronRight" size={18} color={theme.colors.textMuted} />
        </PressableScale>
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>{t('settings.about')}</Text>
        <View style={styles.about}>
          <Text style={styles.rowText}>
            {t('settings.version', { version: Constants.expoConfig?.version ?? '1.0.0' })}
          </Text>
          <LegalNotice />
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    ...COLUMN,
    padding: theme.space.md,
    paddingBottom: theme.space.xl,
    gap: theme.space.lg,
  },
  group: { gap: theme.space.sm },
  label: {
    fontSize: theme.font.caption,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH + 8,
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  rowText: { fontSize: theme.font.body, color: theme.colors.text },
  about: {
    gap: theme.space.sm,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
}));

export { SettingsScreen };
