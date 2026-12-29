// Upcoming Clash tournament days on the chosen server.
import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';

import type { ClashSlot } from '@/api/riot';
import { ErrorView } from '@/components/feedback/error-view';
import { Pulse } from '@/components/ui/pulse';
import { RegionChip } from '@/components/ui/region-chip';
import { ScreenTitle } from '@/components/ui/screen-title';
import { describeError, OFFLINE } from '@/lib/describe-error';
import { countdown } from '@/lib/format';
import { platformShort } from '@/lib/platforms';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { clashOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';
import { usePlatform } from '@/store/hooks';
import { COLUMN } from '@/theme/tokens';

const dayFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

const ClashCard = ({ slot, index }: { slot: ClashSlot; index: number }) => {
  const { t } = useTranslation();
  const start = new Date(slot.startAt);
  return (
    <Animated.View
      // The first few stagger in; the rest are below the fold and appear at once.
      entering={FadeInDown.delay(Math.min(index, 5) * 60).duration(280)}
      style={styles.card}
      testID={testIdFor(TEST_IDS.clash.item, index)}
      accessible
      accessibilityLabel={`${slot.name}, ${slot.day}, ${dayFormat.format(start)}, ${
        slot.cancelled ? t('clash.cancelled') : countdown(slot.startAt)
      }`}
    >
      <View style={styles.date}>
        <Text style={styles.dateDay}>{start.getDate()}</Text>
        <Text style={styles.dateMonth}>
          {start.toLocaleDateString(undefined, { month: 'short' })}
        </Text>
      </View>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>
          {slot.name}
        </Text>
        <Text style={styles.meta}>
          {slot.day} · {dayFormat.format(start)}, {timeFormat.format(start)}
        </Text>
        <Text style={styles.meta}>
          {t('clash.registration', { time: timeFormat.format(new Date(slot.registrationAt)) })}
        </Text>
      </View>
      <Text style={slot.cancelled ? styles.cancelled : styles.countdown}>
        {slot.cancelled ? t('clash.cancelled') : countdown(slot.startAt)}
      </Text>
    </Animated.View>
  );
};

const ClashScreen = () => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isOnline = useIsOnline();
  const isFocused = useIsFocused();
  const platform = usePlatform();
  const query = useQuery({ ...clashOptions(platform), subscribed: isFocused });

  const header = (
    <ScreenTitle
      title={t('clash.title')}
      subtitle={t('clash.subtitle', { region: platformShort(platform) })}
      right={<RegionChip testID={TEST_IDS.clash.regionButton} />}
    />
  );

  if (query.data === undefined && !(query.isPending && isOnline)) {
    return (
      <View style={[styles.root, styles.content, { paddingTop: insets.top + 12 }]}>
        {header}
        <ErrorView
          problem={query.isPending ? OFFLINE : describeError(query.error, isOnline)}
          onRetry={() => {
            query.refetch();
          }}
          testID={TEST_IDS.clash.errorScreen}
        />
      </View>
    );
  }

  return (
    <ScrollView
      testID={TEST_IDS.clash.list}
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      {header}
      {query.data === undefined ? (
        <Pulse>
          {[0, 1, 2].map((row) => (
            <View key={row} style={styles.skeleton} />
          ))}
        </Pulse>
      ) : null}
      {query.data?.length === 0 ? <Text style={styles.empty}>{t('clash.empty')}</Text> : null}
      {query.data?.map((slot, index) => (
        <ClashCard key={slot.id} slot={slot} index={index} />
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    ...COLUMN,
    padding: theme.space.md,
    paddingBottom: theme.space.xl,
    gap: theme.space.md,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  date: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.raised,
  },
  dateDay: { fontSize: theme.font.title, fontWeight: '800', color: theme.colors.text },
  dateMonth: {
    fontSize: theme.font.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: theme.colors.textMuted,
  },
  text: { flex: 1, gap: 2 },
  name: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  meta: { fontSize: theme.font.small, color: theme.colors.textMuted },
  countdown: { fontSize: theme.font.small, fontWeight: '700', color: theme.colors.accent },
  cancelled: { fontSize: theme.font.small, fontWeight: '700', color: theme.colors.danger },
  empty: { paddingVertical: theme.space.lg, textAlign: 'center', color: theme.colors.textMuted },
  skeleton: {
    height: 86,
    marginBottom: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
}));

export { ClashScreen };
