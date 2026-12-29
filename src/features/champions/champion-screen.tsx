// One champion: splash art that moves with the scroll, then play style, abilities, skins
// and story.
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { Champion } from '@/api/champion';
import { ErrorView } from '@/components/feedback/error-view';
import { SkeletonList } from '@/components/feedback/skeleton-list';
import { PressableScale } from '@/components/ui/pressable-scale';
import { ProgressBar } from '@/components/ui/progress-bar';
import { cardArt, splashArt } from '@/lib/ddragon';
import { describeError, NOT_FOUND, OFFLINE } from '@/lib/describe-error';
import { TEST_IDS } from '@/lib/test-ids';
import { useLayout } from '@/lib/use-layout';
import { championOptions, staticDataOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';
import { COLUMN, MIN_TOUCH } from '@/theme/tokens';

import { AbilityPanel } from './ability-panel';
import { SkinCarousel } from './skin-carousel';

// Splash art is 1215×717. The header shows as much of it as the window's width allows,
// between a phone's height and most of a short window.
const ASPECT = 1215 / 717;
const HERO_MIN = 440;
// How much of the header the name and roles cover at its foot.
const TITLE = 190;
const STATS = ['attack', 'defense', 'magic', 'difficulty'] as const;
const LORE_LINES = 5;

type BodyProps = { champion: Champion; version: string; championKey: string };

const ChampionBody = ({ champion, version, championKey }: BodyProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const [loreOpen, setLoreOpen] = useState(false);
  const { width, height } = useLayout();
  const hero = Math.round(Math.max(HERO_MIN, Math.min(width / ASPECT, height * 0.62)));
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  // The art trails the page at half speed, and stretches when the page is pulled down.
  const art = useAnimatedStyle(() => {
    const y = scrollY.get();
    return {
      opacity: interpolate(y, [0, hero * 0.9], [1, 0.25], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(y, [0, hero], [0, -hero * 0.5], Extrapolation.CLAMP) },
        { scale: interpolate(y, [-240, 0], [1.6, 1], Extrapolation.CLAMP) },
      ],
    };
  });

  const openSkin = (index: number) => {
    router.push({
      pathname: '/champion/[key]/skins',
      params: { key: championKey, skin: String(index) },
    });
  };

  const statColors = {
    attack: theme.colors.loss,
    defense: theme.colors.win,
    magic: theme.colors.highlight,
    difficulty: theme.colors.accent,
  };
  const background = theme.colors.background;

  return (
    <View style={styles.root} testID={TEST_IDS.champion.screen}>
      <Animated.View style={[styles.art, { height: hero }, art]}>
        <Image
          source={splashArt(champion.id)}
          // The card art is usually cached already (it is what was tapped to get here),
          // so the header is never empty while the larger picture downloads.
          placeholder={cardArt(champion.id)}
          placeholderContentFit="cover"
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition="top"
          transition={250}
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <LinearGradient
          colors={[`${background}00`, `${background}E6`, background]}
          locations={[0, 0.55, 1]}
          style={[styles.title, { paddingTop: hero - TITLE }]}
        >
          <Animated.View entering={FadeInDown.duration(380)} style={styles.titleText}>
            <Text style={styles.epithet}>{champion.title}</Text>
            <Text
              testID={TEST_IDS.champion.nameText}
              style={styles.name}
              accessibilityRole="header"
            >
              {champion.name}
            </Text>
            <View style={styles.roles}>
              {champion.tags.map((tag) => (
                <View key={tag} style={styles.role}>
                  <Text style={styles.roleLabel}>
                    {t(`champions.role.${tag}`, { defaultValue: tag })}
                  </Text>
                </View>
              ))}
            </View>
          </Animated.View>
        </LinearGradient>

        <View style={styles.body}>
          <View style={styles.column}>
            <Animated.View entering={FadeInDown.delay(80).duration(380)} style={styles.card}>
              <Text style={styles.heading} accessibilityRole="header">
                {t('champion.stats')}
              </Text>
              {STATS.map((stat) => (
                <View
                  key={stat}
                  style={styles.stat}
                  accessible
                  accessibilityLabel={t('champion.statValue', {
                    label: t(`champion.stat.${stat}`),
                    value: champion.info[stat],
                  })}
                >
                  <Text style={styles.statLabel}>{t(`champion.stat.${stat}`)}</Text>
                  <View style={styles.statBar}>
                    <ProgressBar value={champion.info[stat] / 10} color={statColors[stat]} />
                  </View>
                  <Text style={styles.statValue}>{champion.info[stat]}</Text>
                </View>
              ))}
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(140).duration(380)} style={styles.card}>
              <Text style={styles.heading} accessibilityRole="header">
                {t('champion.abilities')}
              </Text>
              <AbilityPanel champion={champion} version={version} />
            </Animated.View>

            <View style={styles.section}>
              <Text style={styles.heading} accessibilityRole="header">
                {t('champion.skins')}
              </Text>
              <Text style={styles.hint}>{t('champion.skinsHint')}</Text>
              <SkinCarousel champion={champion} onOpen={openSkin} />
            </View>

            <View style={styles.card}>
              <Text style={styles.heading} accessibilityRole="header">
                {t('champion.lore')}
              </Text>
              <Text style={styles.prose} numberOfLines={loreOpen ? undefined : LORE_LINES}>
                {champion.lore}
              </Text>
              <PressableScale
                testID={TEST_IDS.champion.loreButton}
                accessibilityState={{ selected: loreOpen }}
                onPress={() => {
                  setLoreOpen(!loreOpen);
                }}
                style={styles.more}
              >
                <Text style={styles.moreLabel}>
                  {t(loreOpen ? 'champion.readLess' : 'champion.readMore')}
                </Text>
              </PressableScale>
            </View>

            {champion.allytips.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.heading} accessibilityRole="header">
                  {t('champion.tips', { name: champion.name })}
                </Text>
                {champion.allytips.map((tip) => (
                  <View key={tip} style={styles.tip}>
                    <View style={styles.bullet} />
                    <Text style={styles.tipText}>{tip}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </View>
      </Animated.ScrollView>
    </View>
  );
};

const ChampionScreen = () => {
  const { key } = useLocalSearchParams<{ key: string }>();
  const isOnline = useIsOnline();
  const assets = useQuery(staticDataOptions());
  const entry = assets.data?.champions[key];
  const champion = useQuery(championOptions(assets.data?.version, entry?.image));

  if (champion.data && assets.data) {
    return (
      <ChampionBody champion={champion.data} version={assets.data.version} championKey={key} />
    );
  }
  // The table has loaded and has no such champion: nothing more will arrive.
  if (assets.data && !entry) {
    return <ErrorView problem={NOT_FOUND} testID={TEST_IDS.champion.errorScreen} />;
  }
  const failure = assets.error ?? champion.error;
  if (!failure && isOnline) {
    return <SkeletonList />;
  }
  return (
    <ErrorView
      problem={failure ? describeError(failure, isOnline) : OFFLINE}
      onRetry={() => {
        if (assets.data) {
          champion.refetch();
        } else {
          assets.refetch();
        }
      }}
      testID={TEST_IDS.champion.errorScreen}
    />
  );
};

const styles = StyleSheet.create((theme) => {
  const card = {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  } as const;
  return {
    root: { flex: 1, backgroundColor: theme.colors.background },
    art: { position: 'absolute', top: 0, left: 0, right: 0 },
    content: { paddingBottom: theme.space.xl },
    title: { paddingHorizontal: theme.space.md, paddingBottom: theme.space.md },
    titleText: { ...COLUMN, gap: theme.space.xs },
    epithet: {
      fontSize: theme.font.small,
      fontWeight: '700',
      letterSpacing: 2,
      textTransform: 'uppercase',
      color: theme.colors.accent,
    },
    name: {
      fontSize: theme.font.display + 10,
      fontFamily: theme.family.display,
      fontWeight: '700',
      color: theme.colors.text,
    },
    roles: { flexDirection: 'row', gap: theme.space.sm, marginTop: theme.space.xs },
    role: {
      paddingVertical: theme.space.xs,
      paddingHorizontal: theme.space.md - theme.space.xs,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.accent,
    },
    roleLabel: { fontSize: theme.font.small, fontWeight: '600', color: theme.colors.text },
    // Opaque, so the art does not show through once the page has scrolled over it.
    body: { padding: theme.space.md, backgroundColor: theme.colors.background },
    column: { ...COLUMN, gap: theme.space.md },
    card,
    section: { gap: theme.space.xs, paddingVertical: theme.space.sm },
    heading: {
      fontSize: theme.font.title - 2,
      fontFamily: theme.family.display,
      fontWeight: '700',
      color: theme.colors.text,
    },
    hint: { fontSize: theme.font.small, color: theme.colors.textMuted },
    stat: { flexDirection: 'row', alignItems: 'center', gap: theme.space.md },
    statLabel: { width: 76, fontSize: theme.font.small, color: theme.colors.textMuted },
    statBar: { flex: 1 },
    statValue: {
      width: 20,
      fontSize: theme.font.small,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
      textAlign: 'right',
      color: theme.colors.text,
    },
    prose: { fontSize: theme.font.body, lineHeight: 24, color: theme.colors.textMuted },
    more: { minHeight: MIN_TOUCH, justifyContent: 'center', alignSelf: 'flex-start' },
    moreLabel: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.accent },
    tip: { flexDirection: 'row', gap: theme.space.sm },
    bullet: {
      width: 6,
      height: 6,
      marginTop: 9,
      borderRadius: 3,
      backgroundColor: theme.colors.accent,
    },
    tipText: { flex: 1, fontSize: theme.font.body, lineHeight: 23, color: theme.colors.textMuted },
  };
});

export { ChampionScreen };
