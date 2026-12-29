// Every champion as a wall of art cards, narrowed by name or role.
import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { ErrorView } from '@/components/feedback/error-view';
import { SkeletonList } from '@/components/feedback/skeleton-list';
import { ChampionCard } from '@/components/ui/champion-card';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { ScreenTitle } from '@/components/ui/screen-title';
import { describeError, OFFLINE } from '@/lib/describe-error';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { CARD_GAP as GAP, useLayout } from '@/lib/use-layout';
import { staticDataOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';
import { CONTENT_MAX, MIN_TOUCH } from '@/theme/tokens';

const ROLES = ['Fighter', 'Tank', 'Mage', 'Assassin', 'Marksman', 'Support'] as const;

type Entry = { key: string; name: string; image: string; tags: string[] };

const keyExtractor = (entry: Entry) => entry.key;

const ChampionsScreen = () => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, columns } = useLayout();
  const isOnline = useIsOnline();
  const query = useQuery(staticDataOptions());
  const [text, setText] = useState('');
  const [role, setRole] = useState<string | null>(null);
  // Typing stays instant; the wall re-filters when React has a moment.
  const needle = useDeferredValue(text).trim().toLowerCase();

  const open = (key: string) => {
    router.push({ pathname: '/champion/[key]', params: { key } });
  };

  if (!query.data) {
    if (query.isPending && isOnline) {
      return <SkeletonList />;
    }
    return (
      <ErrorView
        problem={query.isPending ? OFFLINE : describeError(query.error, isOnline)}
        onRetry={() => {
          query.refetch();
        }}
        testID={TEST_IDS.champions.errorScreen}
      />
    );
  }

  const all: Entry[] = Object.entries(query.data.champions)
    .map(([key, champion]) => ({ key, ...champion }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const shown = all.filter(
    (entry) =>
      (role === null || entry.tags.includes(role)) &&
      (needle === '' || entry.name.toLowerCase().includes(needle)),
  );
  const hasRoles = all.some((entry) => entry.tags.length > 0);
  const padding = theme.space.md;
  const card = Math.floor((width - padding * 2 - GAP * (columns - 1)) / columns);

  const header = (
    <View style={styles.header}>
      <ScreenTitle
        title={t('champions.title')}
        subtitle={t('champions.subtitle', { count: all.length })}
      />
      <View style={styles.field}>
        <Icon name="search" size={20} color={theme.colors.textMuted} />
        <TextInput
          testID={TEST_IDS.champions.searchInput}
          accessibilityLabel={t('champions.searchLabel')}
          value={text}
          onChangeText={setText}
          placeholder={t('champions.searchPlaceholder')}
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
          maxLength={24}
          style={styles.input}
        />
      </View>
      {hasRoles ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.bleed}
          contentContainerStyle={styles.roles}
          keyboardShouldPersistTaps="handled"
        >
          {[null, ...ROLES].map((option, index) => {
            const selected = option === role;
            return (
              <PressableScale
                key={option ?? 'all'}
                testID={testIdFor(TEST_IDS.champions.roleButton, index)}
                haptic
                accessibilityState={{ selected }}
                onPress={() => {
                  setRole(option);
                }}
                style={selected ? styles.chipSelected : styles.chip}
              >
                <Text style={selected ? styles.chipLabelSelected : styles.chipLabel}>
                  {option ? t(`champions.role.${option}`) : t('champions.allRoles')}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <FlashList
      testID={TEST_IDS.champions.list}
      data={shown}
      // A different column count is a different grid: start it afresh.
      key={columns}
      numColumns={columns}
      keyExtractor={keyExtractor}
      style={styles.root}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingHorizontal: padding - GAP / 2,
        paddingBottom: theme.space.xl,
      }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={header}
      ListEmptyComponent={<Text style={styles.empty}>{t('champions.empty')}</Text>}
      renderItem={({ item, index }) => (
        <View style={styles.cell}>
          <ChampionCard
            id={item.key}
            image={item.image}
            name={item.name}
            width={card}
            testID={testIdFor(TEST_IDS.champions.item, index)}
            onPress={open}
          />
        </View>
      )}
    />
  );
};

const styles = StyleSheet.create((theme) => {
  const chip = {
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
    paddingHorizontal: theme.space.md,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  } as const;
  const chipLabel = { fontSize: theme.font.small, fontWeight: '600' } as const;
  return {
    root: { flex: 1, backgroundColor: theme.colors.background },
    // The list is padded by half a gap, and every cell by the other half.
    header: {
      gap: theme.space.md,
      maxWidth: CONTENT_MAX,
      paddingHorizontal: GAP / 2,
      paddingBottom: theme.space.md,
    },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.space.sm,
      minHeight: MIN_TOUCH + 8,
      paddingHorizontal: theme.space.md,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    input: { flex: 1, fontSize: theme.font.body, color: theme.colors.text },
    bleed: { marginHorizontal: -theme.space.md },
    roles: { gap: theme.space.sm, paddingHorizontal: theme.space.md },
    chip,
    chipSelected: {
      ...chip,
      borderColor: theme.colors.accent,
      backgroundColor: theme.colors.accent,
    },
    chipLabel: { ...chipLabel, color: theme.colors.text },
    chipLabelSelected: { ...chipLabel, color: theme.colors.onAccent },
    cell: { padding: GAP / 2, alignItems: 'center' },
    empty: {
      padding: theme.space.lg,
      fontSize: theme.font.body,
      textAlign: 'center',
      color: theme.colors.textMuted,
    },
  };
});

export { ChampionsScreen };
