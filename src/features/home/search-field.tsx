// The Riot ID field. Its border lights up on focus and the button turns into a spinner
// while the lookup runs.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { RegionChip } from '@/components/ui/region-chip';
import { platformShort } from '@/lib/platforms';
import { TEST_IDS } from '@/lib/test-ids';
import { MIN_TOUCH } from '@/theme/tokens';

import { usePlayerSearch } from './use-player-search';

const SearchField = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const search = usePlayerSearch();
  const [text, setText] = useState('');
  const focus = useSharedValue(0);

  const border = theme.colors.border;
  const accent = theme.colors.accent;
  const ring = useAnimatedStyle(() => ({
    borderColor: interpolateColor(focus.get(), [0, 1], [border, accent]),
  }));

  const submit = () => {
    search.submit(text);
  };

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.field, ring]}>
        <Icon name="search" size={20} color={theme.colors.textMuted} />
        <TextInput
          testID={TEST_IDS.home.searchInput}
          accessibilityLabel={t('home.searchLabel')}
          value={text}
          onChangeText={(next) => {
            setText(next);
            if (search.error) {
              search.clearError();
            }
          }}
          onFocus={() => {
            focus.set(withTiming(1, { duration: 180 }));
          }}
          onBlur={() => {
            focus.set(withTiming(0, { duration: 180 }));
          }}
          onSubmitEditing={submit}
          placeholder={t('home.searchPlaceholder')}
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType="search"
          maxLength={24}
          style={styles.input}
        />
        <RegionChip testID={TEST_IDS.home.regionButton} />
      </Animated.View>

      <PressableScale
        testID={TEST_IDS.home.searchButton}
        haptic
        disabled={search.isSearching}
        accessibilityLabel={search.isSearching ? t('home.searching') : t('home.search')}
        accessibilityState={{ disabled: search.isSearching }}
        onPress={submit}
        style={styles.button}
      >
        {search.isSearching ? (
          <ActivityIndicator color={theme.colors.onAccent} />
        ) : (
          <Text style={styles.buttonLabel}>{t('home.search')}</Text>
        )}
      </PressableScale>

      {search.error ? (
        <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)}>
          <Text
            testID={TEST_IDS.home.searchErrorText}
            style={styles.error}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {t(`home.error.${search.error}`, { region: platformShort(search.platform) })}
          </Text>
        </Animated.View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { gap: theme.space.sm },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    paddingLeft: theme.space.md,
    paddingRight: theme.space.xs,
    paddingVertical: theme.space.xs,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    backgroundColor: theme.colors.surface,
  },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH,
    fontSize: theme.font.body,
    color: theme.colors.text,
  },
  button: {
    minHeight: MIN_TOUCH + 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.accent,
  },
  buttonLabel: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.onAccent },
  error: { fontSize: theme.font.small, color: theme.colors.danger },
}));

export { SearchField };
