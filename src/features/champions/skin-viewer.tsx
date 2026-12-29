// Artwork, full screen. Swipe between skins. A phone is tall, so the tall card art is shown
// first; the wide painting is one tap away. Either can be shared or saved, and the wide one
// can be framed behind a mock lock screen so only the chosen part is saved.
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import type { Champion } from '@/api/champion';
import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { cardArt, splashArt } from '@/lib/ddragon';
import { shareImage } from '@/lib/share-image';
import { TEST_IDS } from '@/lib/test-ids';
import { WIDE_MIN } from '@/lib/use-layout';
import { championOptions, staticDataOptions } from '@/queries/riot';
import { ART_CLEAR, ART_SCRIM, MIN_TOUCH, ON_ART } from '@/theme/tokens';

// Splash art is 1215×717.
const WALLPAPER_HINT =
  Platform.OS === 'android' ? 'skins.wallpaperHintAndroid' : 'skins.wallpaperHint';

const ASPECT = 1215 / 717;
const SHAPES = ['tall', 'wide'] as const;
type Shape = (typeof SHAPES)[number];

type PageProps = {
  image: string;
  skin: number;
  shape: Shape;
  width: number;
  height: number;
  onPress: () => void;
};

const Page = ({ image, skin, shape, width, height, onPress }: PageProps) => (
  <Pressable onPress={onPress} accessible={false} style={{ width, height }}>
    {shape === 'tall' ? (
      <Image
        source={cardArt(image, skin)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="top"
        transition={250}
        cachePolicy="memory-disk"
        accessibilityIgnoresInvertColors
      />
    ) : (
      <>
        {/* The whole painting, on a blurred copy of the card art that fills the rest. */}
        <Image
          source={cardArt(image, skin)}
          style={styles.backdrop}
          contentFit="cover"
          blurRadius={40}
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
        <Image
          source={splashArt(image, skin)}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={250}
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      </>
    )}
  </Pressable>
);

type PillProps = {
  icon?: IconName;
  label: string;
  testID: string;
  selected?: boolean;
  onPress: () => void;
};

const Pill = ({ icon, label, testID, selected, onPress }: PillProps) => (
  <PressableScale
    testID={testID}
    haptic
    accessibilityState={selected === undefined ? undefined : { selected }}
    onPress={onPress}
    style={styles.pill(selected ?? false)}
  >
    {icon ? <Icon name={icon} size={18} color={ON_ART} /> : null}
    <Text style={styles.pillLabel(selected ?? false)}>{label}</Text>
  </PressableScale>
);

type FramingProps = {
  uri: string;
  width: number;
  height: number;
  // How far across the painting the left edge of the screen sits, as a share of its width.
  onMove: (left: number) => void;
};

// The wide painting behind a stand-in lock screen. It scrolls sideways under the clock:
// whatever is on screen is the part that gets saved.
const LockScreenFraming = ({ uri, width, height, onMove }: FramingProps) => {
  const insets = useSafeAreaInsets();
  const [now] = useState(() => new Date());
  const artWidth = Math.max(width, Math.round(height * ASPECT));
  return (
    <Animated.View
      entering={FadeIn.duration(220)}
      exiting={FadeOut.duration(160)}
      style={styles.fill}
    >
      <ScrollView
        horizontal
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={32}
        contentOffset={{ x: (artWidth - width) / 2, y: 0 }}
        onScroll={(event) => {
          onMove(event.nativeEvent.contentOffset.x / artWidth);
        }}
      >
        <Image
          source={uri}
          style={{ width: artWidth, height }}
          contentFit="cover"
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      </ScrollView>
      <View pointerEvents="none" style={[styles.lock, { paddingTop: insets.top + 64 }]}>
        <Icon name="lock" size={20} color={ON_ART} />
        <Text style={styles.date}>
          {now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <Text style={styles.clock}>
          {now
            .toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
            .replace(/\s?[AP]M$/i, '')}
        </Text>
      </View>
    </Animated.View>
  );
};

type BodyProps = { champion: Champion; start: number };

const ViewerBody = ({ champion, start }: BodyProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const last = champion.skins.length - 1;
  const [index, setIndex] = useState(Math.min(Math.max(0, start), last));
  // The tall art is small (308×560): fine on a phone, soft on a tablet. A roomy or
  // landscape window opens on the wide painting.
  const [shape, setShape] = useState<Shape>(width >= WIDE_MIN || width > height ? 'wide' : 'tall');
  const [chrome, setChrome] = useState(true);
  const [framing, setFraming] = useState(false);
  const [share, setShare] = useState<'idle' | 'busy' | 'failed'>('idle');
  const visible = Math.min(1, width / Math.max(width, Math.round(height * ASPECT)));
  // Where the framing strip rests when it opens: the middle of the painting.
  const left = useRef((1 - visible) / 2);

  const skin = champion.skins[index] ?? champion.skins[0];
  if (!skin) {
    return null;
  }
  const wide = splashArt(champion.id, skin.num);
  const label = skin.num === 0 ? champion.name : skin.name;

  const idleLabel = framing ? t('skins.shareFramed') : t('skins.share');
  const shareLabel = share === 'busy' ? t('skins.sharing') : idleLabel;

  const toggleChrome = () => {
    setChrome(!chrome);
  };

  const shareCurrent = async () => {
    setShare('busy');
    const name = `${champion.id}_${skin.num}`;
    try {
      if (framing) {
        await shareImage(wide, `${name}.jpg`, { left: left.current, width: visible });
      } else if (shape === 'tall') {
        await shareImage(cardArt(champion.id, skin.num), `${name}_tall.jpg`);
      } else {
        await shareImage(wide, `${name}.jpg`);
      }
      setShare('idle');
    } catch {
      setShare('failed');
    }
  };

  return (
    <View style={styles.root} testID={TEST_IDS.skins.screen}>
      <StatusBar style="light" />
      <ScrollView
        horizontal
        pagingEnabled
        scrollEnabled={!framing}
        showsHorizontalScrollIndicator={false}
        contentOffset={{ x: index * width, y: 0 }}
        onMomentumScrollEnd={(event) => {
          setIndex(
            Math.min(last, Math.max(0, Math.round(event.nativeEvent.contentOffset.x / width))),
          );
          setShare('idle');
        }}
      >
        {champion.skins.map((item, position) =>
          // Only the page on screen and its two neighbours hold a decoded picture.
          Math.abs(position - index) <= 1 ? (
            <Page
              key={item.num}
              image={champion.id}
              skin={item.num}
              shape={shape}
              width={width}
              height={height}
              onPress={toggleChrome}
            />
          ) : (
            <View key={item.num} style={{ width, height }} />
          ),
        )}
      </ScrollView>

      {framing ? (
        <LockScreenFraming
          uri={wide}
          width={width}
          height={height}
          onMove={(next) => {
            left.current = next;
          }}
        />
      ) : null}

      {chrome || framing ? (
        <Animated.View
          entering={FadeIn.duration(180)}
          exiting={FadeOut.duration(180)}
          pointerEvents="box-none"
          style={styles.fill}
        >
          <LinearGradient
            colors={[ART_SCRIM, ART_CLEAR]}
            pointerEvents="box-none"
            style={[styles.top, { paddingTop: insets.top + theme.space.sm }]}
          >
            {framing ? (
              <Pill
                icon="close"
                label={t('action.cancel')}
                testID={TEST_IDS.skins.cancelButton}
                onPress={() => {
                  setFraming(false);
                  setShare('idle');
                }}
              />
            ) : (
              <>
                <PressableScale
                  testID={TEST_IDS.skins.closeButton}
                  accessibilityLabel={t('skins.close')}
                  onPress={() => {
                    router.back();
                  }}
                  style={styles.round}
                >
                  <Icon name="close" color={ON_ART} />
                </PressableScale>
                <View style={styles.caption}>
                  <Text testID={TEST_IDS.skins.nameText} style={styles.skinName} numberOfLines={1}>
                    {label}
                  </Text>
                  <Text style={styles.count}>
                    {t('skins.count', { index: index + 1, count: champion.skins.length })}
                  </Text>
                </View>
                <View style={styles.roundSpace} />
              </>
            )}
          </LinearGradient>

          <LinearGradient
            colors={[ART_CLEAR, ART_SCRIM]}
            pointerEvents="box-none"
            style={[styles.bottom, { paddingBottom: insets.bottom + theme.space.md }]}
          >
            {share === 'failed' ? (
              <Text
                testID={TEST_IDS.skins.errorText}
                style={styles.hintText}
                accessibilityRole="alert"
              >
                {t('skins.shareFailed')}
              </Text>
            ) : (
              <Text style={styles.hintText}>{t(framing ? 'skins.frameHint' : WALLPAPER_HINT)}</Text>
            )}
            {framing ? null : (
              <View style={styles.actions}>
                {SHAPES.map((option) => (
                  <Pill
                    key={option}
                    label={t(`skins.shape.${option}`)}
                    testID={TEST_IDS.skins.shapeButton[option]}
                    selected={shape === option}
                    onPress={() => {
                      setShape(option);
                      setShare('idle');
                    }}
                  />
                ))}
              </View>
            )}
            <View style={styles.actions}>
              <Pill
                icon="share"
                label={shareLabel}
                testID={TEST_IDS.skins.shareButton}
                onPress={() => {
                  if (share !== 'busy') {
                    shareCurrent();
                  }
                }}
              />
              {framing ? null : (
                <Pill
                  icon="lock"
                  label={t('skins.preview')}
                  testID={TEST_IDS.skins.previewButton}
                  onPress={() => {
                    left.current = (1 - visible) / 2;
                    setFraming(true);
                    setShare('idle');
                  }}
                />
              )}
            </View>
          </LinearGradient>
        </Animated.View>
      ) : null}
    </View>
  );
};

const SkinViewer = () => {
  const { key, skin } = useLocalSearchParams<{ key: string; skin?: string }>();
  const router = useRouter();
  const assets = useQuery(staticDataOptions());
  const champion = useQuery(
    championOptions(assets.data?.version, assets.data?.champions[key]?.image),
  );

  if (champion.data) {
    return <ViewerBody champion={champion.data} start={Number(skin) || 0} />;
  }
  // Reached from the champion screen, so the record is normally cached already. Without
  // it there is nothing to show: a dark screen that a tap leaves.
  return (
    <Pressable
      style={styles.root}
      accessibilityRole="button"
      testID={TEST_IDS.skins.closeButton}
      onPress={() => {
        router.back();
      }}
    />
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: ART_SCRIM },
  fill: { ...StyleSheet.absoluteFillObject },
  backdrop: { ...StyleSheet.absoluteFillObject, opacity: 0.55 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    paddingHorizontal: theme.space.md,
    paddingBottom: theme.space.xl,
  },
  round: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MIN_TOUCH / 2,
    borderWidth: 1,
    borderColor: theme.colors.frameFrom,
    backgroundColor: ART_SCRIM,
  },
  roundSpace: { width: MIN_TOUCH },
  caption: { flex: 1, alignItems: 'center', gap: 2 },
  skinName: {
    fontSize: theme.font.title - 2,
    fontFamily: theme.family.display,
    fontWeight: '700',
    color: ON_ART,
  },
  count: { fontSize: theme.font.small, fontVariant: ['tabular-nums'], color: ON_ART },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: theme.space.md,
    paddingTop: theme.space.xl,
    paddingHorizontal: theme.space.md,
  },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: theme.space.md },
  pill: (selected: boolean) => ({
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    minHeight: MIN_TOUCH + 4,
    paddingHorizontal: theme.space.md + theme.space.xs,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.frameFrom,
    backgroundColor: selected ? theme.colors.frameFrom : ART_SCRIM,
  }),
  pillLabel: (selected: boolean) => ({
    fontSize: theme.font.body,
    fontWeight: '700',
    color: selected ? theme.colors.onAccent : ON_ART,
  }),
  hintText: { fontSize: theme.font.small, textAlign: 'center', color: ON_ART },
  lock: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: theme.space.xs,
  },
  date: { fontSize: theme.font.body + 2, fontWeight: '600', color: ON_ART },
  clock: {
    fontSize: 88,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
    color: ON_ART,
  },
}));

export { SkinViewer };
