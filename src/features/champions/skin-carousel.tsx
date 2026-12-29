// A champion's skins as a cover-flow strip: the card under the finger stands forward, its
// neighbours step back and dim. One shared scroll value drives every card on the UI
// thread, so nothing re-renders while it moves.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { Champion } from '@/api/champion';
import { PressableScale } from '@/components/ui/pressable-scale';
import { cardArt } from '@/lib/ddragon';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { ART_CLEAR, ART_SCRIM, ON_ART } from '@/theme/tokens';

const CARD_WIDTH = 190;
const CARD_HEIGHT = 345;
const GAP = 12;
const STEP = CARD_WIDTH + GAP;

type CardProps = {
  image: string;
  skin: Champion['skins'][number];
  label: string;
  index: number;
  count: number;
  scrollX: SharedValue<number>;
  onPress: (index: number) => void;
};

const SkinCard = ({ image, skin, label, index, count, scrollX, onPress }: CardProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const lift = useAnimatedStyle(() => {
    const distance = Math.abs(scrollX.get() / STEP - index);
    return {
      opacity: interpolate(distance, [0, 1.5], [1, 0.55], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(distance, [0, 1.5], [1, 0.88], Extrapolation.CLAMP) }],
    };
  });
  // The picture slides a little against its frame as the strip moves.
  const drift = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: interpolate(
          scrollX.get() / STEP - index,
          [-1, 1],
          [-14, 14],
          Extrapolation.CLAMP,
        ),
      },
      { scale: 1.12 },
    ],
  }));

  return (
    <Animated.View style={[styles.slot, lift]}>
      <PressableScale
        testID={testIdFor(TEST_IDS.champion.skinItem, index)}
        haptic
        accessibilityLabel={t('champion.skinLabel', { name: label, index: index + 1, count })}
        onPress={() => {
          onPress(index);
        }}
      >
        <LinearGradient
          colors={[theme.colors.frameFrom, theme.colors.frameTo]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.frame}
        >
          <View style={styles.inner}>
            <Animated.View style={[StyleSheet.absoluteFill, drift]}>
              <Image
                source={cardArt(image, skin.num)}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={200}
                cachePolicy="memory-disk"
              />
            </Animated.View>
            <LinearGradient colors={[ART_CLEAR, ART_SCRIM]} style={styles.scrim} />
            <Text style={styles.name} numberOfLines={2}>
              {label}
            </Text>
          </View>
        </LinearGradient>
      </PressableScale>
    </Animated.View>
  );
};

type Props = { champion: Champion; onOpen: (index: number) => void };

const SkinCarousel = ({ champion, onOpen }: Props) => {
  const { t } = useTranslation();
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.set(event.contentOffset.x);
  });

  return (
    <Animated.ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={STEP}
      decelerationRate="fast"
      onScroll={onScroll}
      scrollEventThrottle={16}
      style={styles.bleed}
      contentContainerStyle={styles.content}
    >
      {champion.skins.map((skin, index) => (
        <SkinCard
          key={skin.num}
          image={champion.id}
          skin={skin}
          // Data Dragon names the base look "default".
          label={skin.num === 0 ? t('champion.defaultSkin') : skin.name}
          index={index}
          count={champion.skins.length}
          scrollX={scrollX}
          onPress={onOpen}
        />
      ))}
    </Animated.ScrollView>
  );
};

const styles = StyleSheet.create((theme) => ({
  bleed: { marginHorizontal: -theme.space.md },
  content: { paddingHorizontal: theme.space.md, paddingVertical: theme.space.sm },
  slot: { width: CARD_WIDTH, marginRight: GAP },
  frame: { width: CARD_WIDTH, height: CARD_HEIGHT, padding: 1, borderRadius: theme.radius.lg },
  inner: {
    flex: 1,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: theme.radius.lg - 1,
    backgroundColor: theme.colors.raised,
  },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '40%' },
  name: {
    padding: theme.space.md,
    fontSize: theme.font.body,
    fontFamily: theme.family.display,
    fontWeight: '700',
    color: ON_ART,
  },
}));

export { SkinCarousel };
