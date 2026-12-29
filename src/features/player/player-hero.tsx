// The top of a profile. The avatar and name shrink and fade as the list scrolls under the
// top bar, and stretch a little when the list is pulled down. All of it follows one
// shared value on the UI thread.
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { Profile, StaticData } from '@/api/riot';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { profileIcon } from '@/lib/ddragon';
import { platformShort } from '@/lib/platforms';
import { TEST_IDS } from '@/lib/test-ids';
import { tierColor } from '@/theme/tokens';

import { RankCard } from './rank-card';

type Props = {
  profile: Profile;
  assets: StaticData | undefined;
  scrollY: SharedValue<number>;
  topInset: number;
  // How far the list is inset on each side; the glow reaches past it to the window's edge.
  bleed: number;
};

const AVATAR = 88;
const COLLAPSE = 140;

const PlayerHero = ({ profile, assets, scrollY, topInset, bleed }: Props) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const solo = profile.ranks.find((r) => r.queue === 'solo');
  const flex = profile.ranks.find((r) => r.queue === 'flex');
  const tint = tierColor((solo ?? flex)?.tier);

  const avatar = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, COLLAPSE], [1, 0], Extrapolation.CLAMP),
    transform: [
      {
        scale: interpolate(scrollY.get(), [-120, 0, COLLAPSE], [1.25, 1, 0.7], Extrapolation.CLAMP),
      },
    ],
  }));
  const identity = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [COLLAPSE * 0.4, COLLAPSE], [1, 0], Extrapolation.CLAMP),
  }));
  // The glow grows with an over-pull instead of leaving a gap above it.
  const glow = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(scrollY.get(), [-200, 0], [1.8, 1], Extrapolation.CLAMP) }],
  }));

  return (
    <View>
      <Animated.View style={[styles.glow, { left: -bleed, right: -bleed }, glow]}>
        <LinearGradient
          colors={[`${tint}66`, `${tint}1A`, `${theme.colors.background}00`]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View style={[styles.identity, { paddingTop: topInset + 56 }]}>
        <Animated.View style={[styles.avatarRing(tint), avatar]}>
          <RemoteIcon uri={profileIcon(assets, profile.profileIconId)} size={AVATAR} round />
        </Animated.View>
        <Animated.View style={[styles.names, identity]}>
          <Text
            style={styles.name}
            testID={TEST_IDS.player.nameText}
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {profile.gameName}
            <Text style={styles.tag}> #{profile.tagLine}</Text>
          </Text>
          <View style={styles.chips}>
            <Text style={styles.chip}>{t('player.level', { level: profile.level })}</Text>
            <Text style={styles.chip}>{platformShort(profile.platform)}</Text>
          </View>
        </Animated.View>
      </View>

      <View style={styles.ranks}>
        <RankCard queue="solo" rank={solo} />
        <RankCard queue="flex" rank={flex} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 300, transformOrigin: 'top' },
  identity: { alignItems: 'center', gap: theme.space.md, paddingHorizontal: theme.space.md },
  avatarRing: (color: string) => ({
    padding: 3,
    borderRadius: (AVATAR + 12) / 2,
    borderWidth: 3,
    borderColor: color,
  }),
  names: { alignItems: 'center', gap: theme.space.sm },
  name: {
    fontSize: theme.font.display - 6,
    fontWeight: '800',
    letterSpacing: -0.4,
    color: theme.colors.text,
  },
  tag: { fontWeight: '500', color: theme.colors.textMuted },
  chips: { flexDirection: 'row', gap: theme.space.sm },
  chip: {
    overflow: 'hidden',
    paddingHorizontal: theme.space.md,
    paddingVertical: theme.space.xs,
    borderRadius: theme.radius.pill,
    fontSize: theme.font.small,
    fontWeight: '600',
    color: theme.colors.text,
    backgroundColor: theme.colors.raised,
  },
  ranks: {
    flexDirection: 'row',
    gap: theme.space.sm,
    paddingHorizontal: theme.space.md,
    paddingTop: theme.space.lg,
  },
}));

export { COLLAPSE, PlayerHero };
