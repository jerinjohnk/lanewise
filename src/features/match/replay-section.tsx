// The game played back on the map. Riot records where every player stood once a minute,
// plus each kill, tower and monster with its place; the dots glide between those minutes.
// The timeline is a strip that scrolls under a fixed playhead, so scrubbing is an ordinary
// native scroll, and one shared value moves all ten dots on the UI thread.
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  FadeIn,
  interpolate,
  ReduceMotion,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { scheduleOnRN } from 'react-native-worklets';

import type { MatchDetail, Replay, ReplayEvent, StaticData } from '@/api/riot';
import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Pulse } from '@/components/ui/pulse';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { championIcon, championName, mapImage } from '@/lib/ddragon';
import { compact, duration } from '@/lib/format';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { buildsOptions } from '@/queries/riot';
import { MIN_TOUCH, ON_ART } from '@/theme/tokens';

const SUMMONERS_RIFT = 11;
// The corners of Summoner's Rift in the game's own units, from Riot's documentation.
const BOUNDS = { minX: -120, maxX: 14870, minY: -120, maxY: 14980 };
const BLUE = 100;
const DOT = 26;
// Drawn over the champions, so kept small.
const MARK = 18;
// Timeline width for one minute of game, and how long a minute takes to play back.
const PX_PER_MINUTE = 34;
const MS_PER_MINUTE = 650;
const MAX_ROWS = 4;
const MAP_MAX = 520;

const ICONS = {
  kill: 'swords',
  tower: 'tower',
  inhibitor: 'tower',
  dragon: 'flame',
  baron: 'flame',
  herald: 'flame',
  grubs: 'flame',
  atakhan: 'flame',
} as const satisfies Record<string, IconName>;
type Kind = keyof typeof ICONS;
// The server may one day send a kind this build has no picture for; those are skipped.
const isKnown = (kind: string): kind is Kind => kind in ICONS;
const iconFor = (kind: string) => (isKnown(kind) ? ICONS[kind] : 'swords');

// A place in game units as a share (0 to 1) of the map picture, from its top-left corner.
const onMap = (x: number, y: number) => ({
  left: (x - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX),
  top: 1 - (y - BOUNDS.minY) / (BOUNDS.maxY - BOUNDS.minY),
});

// What happened between this frame and the next.
const eventsDuring = (replay: Replay, minute: number) => {
  const from = replay.frames[minute]?.at ?? 0;
  const until = replay.frames[minute + 1]?.at ?? Number.POSITIVE_INFINITY;
  return replay.events.filter(
    (event) => event.at >= from && event.at < until && isKnown(event.kind),
  );
};

// Blue's gold minus red's at a frame. The first five players are the blue side.
const goldLead = (replay: Replay, minute: number) =>
  (replay.frames[minute]?.players ?? []).reduce(
    (lead, player, index) => lead + (index < 5 ? player.gold : -player.gold),
    0,
  );

type DotProps = {
  xs: number[];
  ys: number[];
  steps: number[];
  time: SharedValue<number>;
  uri: string | null;
  blue: boolean;
};

const PlayerDot = ({ xs, ys, steps, time, uri, blue }: DotProps) => {
  const move = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(time.get(), steps, xs, Extrapolation.CLAMP) },
      { translateY: interpolate(time.get(), steps, ys, Extrapolation.CLAMP) },
    ],
  }));
  return (
    <Animated.View style={[styles.dot(blue), move]}>
      <RemoteIcon uri={uri} size={DOT - 4} round />
    </Animated.View>
  );
};

type BodyProps = {
  replay: Replay;
  match: MatchDetail;
  assets: StaticData | undefined;
  // The card's outer width.
  width: number;
};

const ReplayBody = ({ replay, match, assets, width }: BodyProps) => {
  const { t } = useTranslation();
  const { theme } = useUnistyles();
  // The map fills the card up to a size that still leaves the timeline on screen.
  const size = Math.min(width - theme.space.md * 2, MAP_MAX);
  const stripWidth = width;
  const last = replay.frames.length - 1;
  const [minute, setMinute] = useState(0);
  const [playing, setPlaying] = useState(false);
  // Game time in frames (minutes), fractions included.
  const time = useSharedValue(0);
  const playhead = useSharedValue(0);
  const driving = useSharedValue(false);
  const strip = useAnimatedRef<Animated.ScrollView>();

  const steps = replay.frames.map((_, index) => index);
  const tracks = match.participants.slice(0, 10).map((_, index) => {
    const spots = replay.frames.map((frame) => {
      const player = frame.players[index];
      return onMap(player?.x ?? 0, player?.y ?? 0);
    });
    return {
      xs: spots.map((spot) => spot.left * size - DOT / 2),
      ys: spots.map((spot) => spot.top * size - DOT / 2),
    };
  });

  // While playing, the playhead animates and pulls the strip along with it.
  useAnimatedReaction(
    () => playhead.get(),
    (value) => {
      if (driving.get()) {
        time.set(value);
        scrollTo(strip, value * PX_PER_MINUTE, 0, false);
      }
    },
  );
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.floor(time.get() + 0.001))),
    (current, previous) => {
      if (current !== previous) {
        scheduleOnRN(setMinute, current);
      }
    },
  );
  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      // A finger on the strip takes over from playback.
      driving.set(false);
      cancelAnimation(playhead);
      scheduleOnRN(setPlaying, false);
    },
    onScroll: (event) => {
      if (!driving.get()) {
        time.set(Math.min(last, Math.max(0, event.contentOffset.x / PX_PER_MINUTE)));
      }
    },
  });

  const pause = () => {
    driving.set(false);
    cancelAnimation(playhead);
    setPlaying(false);
  };
  const play = () => {
    const from = time.get() >= last - 0.01 ? 0 : time.get();
    playhead.set(from);
    driving.set(true);
    setPlaying(true);
    playhead.set(
      withTiming(
        last,
        {
          duration: (last - from) * MS_PER_MINUTE,
          easing: Easing.linear,
          // Playback is asked for, not decoration: it runs with Reduce Motion on too.
          reduceMotion: ReduceMotion.Never,
        },
        (finished) => {
          if (finished) {
            driving.set(false);
            scheduleOnRN(setPlaying, false);
          }
        },
      ),
    );
  };
  // One minute forwards or back, for assistive technology and for a tap on an event.
  const jump = (target: number) => {
    const next = Math.min(last, Math.max(0, target));
    pause();
    time.set(next);
    setMinute(next);
    strip.current?.scrollTo({ x: next * PX_PER_MINUTE, animated: false });
  };

  const sideName = (team: number) => t(team === BLUE ? 'match.side.blue' : 'match.side.red');
  const champion = (participantId: number) =>
    championName(assets, match.participants[participantId - 1]?.championId ?? 0);
  const describe = (event: ReplayEvent) => {
    if (event.kind !== 'kill' && isKnown(event.kind)) {
      return t(`match.event.${event.kind}`, { team: sideName(event.team) });
    }
    return event.actor
      ? t('match.event.kill', { actor: champion(event.actor), victim: champion(event.victim) })
      : t('match.event.executed', { victim: champion(event.victim) });
  };
  const sideColor = (team: number) => (team === BLUE ? theme.colors.win : theme.colors.loss);

  const now = eventsDuring(replay, minute);
  const lead = goldLead(replay, minute);
  const clock = duration(replay.frames[minute]?.at ?? 0);

  return (
    <Animated.View entering={FadeIn.duration(220)} style={styles.body}>
      <View
        testID={TEST_IDS.match.replayMap}
        style={styles.map(size)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`${t('match.replay')}, ${t('match.replayTime')} ${clock}`}
      >
        <Image
          source={mapImage(assets, SUMMONERS_RIFT)}
          style={{ width: size, height: size }}
          contentFit="cover"
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
        {tracks.map((track, index) => {
          const player = match.participants[index];
          return (
            <PlayerDot
              // By position: bots in a co-op game all share one puuid.
              key={index}
              xs={track.xs}
              ys={track.ys}
              steps={steps}
              time={time}
              uri={championIcon(assets, player?.championId ?? 0)}
              blue={player?.teamId === BLUE}
            />
          );
        })}
        {now.map((event, index) => {
          const spot = onMap(event.x, event.y);
          return (
            <Animated.View
              // Events are in time order and never reorder within a minute.
              key={`${minute}-${index}`}
              entering={FadeIn.duration(200)}
              style={[
                styles.mark(sideColor(event.team)),
                { left: spot.left * size - MARK / 2, top: spot.top * size - MARK / 2 },
              ]}
            >
              <Icon name={iconFor(event.kind)} size={12} color={ON_ART} />
            </Animated.View>
          );
        })}
      </View>

      <View style={styles.controls}>
        <PressableScale
          testID={TEST_IDS.match.replayPlayButton}
          haptic
          accessibilityLabel={t(playing ? 'match.replayPause' : 'match.replayPlay')}
          onPress={playing ? pause : play}
          style={styles.play}
        >
          <Icon name={playing ? 'pause' : 'play'} size={20} color={theme.colors.onAccent} />
        </PressableScale>
        <View style={styles.readout}>
          <Text testID={TEST_IDS.match.replayTimeText} style={styles.clock}>
            {clock}
          </Text>
          <Text
            testID={TEST_IDS.match.replayLeadText}
            style={styles.lead(
              lead === 0 ? theme.colors.textMuted : sideColor(lead > 0 ? 100 : 200),
            )}
          >
            {lead === 0
              ? t('match.replayEven')
              : t('match.replayLead', {
                  team: sideName(lead > 0 ? 100 : 200),
                  gold: compact(Math.abs(lead)),
                })}
          </Text>
        </View>
      </View>

      <View
        testID={TEST_IDS.match.replayTimeline}
        style={styles.strip}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('match.replayTime')}
        accessibilityValue={{ text: clock }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          jump(minute + (event.nativeEvent.actionName === 'increment' ? 1 : -1));
        }}
      >
        <Animated.ScrollView
          ref={strip}
          horizontal
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          decelerationRate="fast"
          onScroll={onScroll}
          contentContainerStyle={{ paddingHorizontal: stripWidth / 2 }}
        >
          <View style={styles.track(last * PX_PER_MINUTE)}>
            {steps.map((step) => (
              <View key={step} style={styles.tick(step % 5 === 0, step * PX_PER_MINUTE)}>
                {step % 5 === 0 ? <Text style={styles.tickLabel}>{step}</Text> : null}
              </View>
            ))}
            {replay.events.map((event, index) => (
              <View
                key={index}
                style={styles.pip(
                  sideColor(event.team),
                  event.kind !== 'kill',
                  event.team === BLUE,
                  (event.at / 60) * PX_PER_MINUTE,
                )}
              />
            ))}
          </View>
        </Animated.ScrollView>
        <View pointerEvents="none" style={styles.playhead} />
      </View>

      <View style={styles.feed}>
        {now.length === 0 ? <Text style={styles.muted}>{t('match.replayQuiet')}</Text> : null}
        {now.slice(0, MAX_ROWS).map((event, index) => (
          <View
            key={`${minute}-${index}`}
            testID={testIdFor(TEST_IDS.match.replayEventItem, index)}
            style={styles.row}
            accessible
            accessibilityLabel={t('match.event.jump', {
              time: duration(event.at),
              what: describe(event),
            })}
          >
            <Text style={styles.rowTime}>{duration(event.at)}</Text>
            <Icon name={iconFor(event.kind)} size={16} color={sideColor(event.team)} />
            <Text style={styles.rowText} numberOfLines={1}>
              {describe(event)}
            </Text>
          </View>
        ))}
        {now.length > MAX_ROWS ? (
          <Text style={styles.muted}>
            {t('match.replayMore', { count: now.length - MAX_ROWS })}
          </Text>
        ) : null}
      </View>
      <Text style={styles.note}>{t('match.replayNote')}</Text>
    </Animated.View>
  );
};

type Props = {
  match: MatchDetail;
  platform: string;
  assets: StaticData | undefined;
  width: number;
};

const ReplaySection = ({ match, platform, assets, width }: Props) => {
  const { t } = useTranslation();
  const query = useQuery(buildsOptions(platform, match.id));
  // Positions only make sense on the map they were recorded on.
  if (match.mapId !== SUMMONERS_RIFT) {
    return null;
  }
  const replay = query.data?.replay;
  if (query.data && (!replay || replay.frames.length < 2)) {
    return null;
  }

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.heading} accessibilityRole="header">
          {t('match.replay')}
        </Text>
        <Text style={styles.muted}>{t('match.replayHint')}</Text>
      </View>
      {query.isPending ? (
        <Pulse>
          <View style={styles.placeholder} />
        </Pulse>
      ) : null}
      {query.isError ? (
        <View style={styles.failed}>
          <Text style={styles.muted}>{t('match.replayFailed')}</Text>
          <PressableScale
            testID={TEST_IDS.match.replayRetryButton}
            onPress={() => {
              query.refetch();
            }}
            style={styles.retry}
          >
            <Text style={styles.retryLabel}>{t('action.retry')}</Text>
          </PressableScale>
        </View>
      ) : null}
      {replay ? <ReplayBody replay={replay} match={match} assets={assets} width={width} /> : null}
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  card: {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  },
  head: { gap: theme.space.xs },
  heading: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  muted: { fontSize: theme.font.small, color: theme.colors.textMuted },
  note: { fontSize: theme.font.caption, color: theme.colors.textMuted },
  placeholder: { height: 260, borderRadius: theme.radius.md, backgroundColor: theme.colors.raised },
  failed: { gap: theme.space.xs, alignItems: 'flex-start' },
  retry: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  retryLabel: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.accent },
  body: { gap: theme.space.md },
  map: (size: number) => ({
    width: size,
    height: size,
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.frameFrom,
    backgroundColor: theme.colors.raised,
  }),
  dot: (blue: boolean) => ({
    position: 'absolute',
    top: 0,
    left: 0,
    width: DOT,
    height: DOT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DOT / 2,
    backgroundColor: blue ? theme.colors.win : theme.colors.loss,
  }),
  mark: (color: string) => ({
    position: 'absolute',
    width: MARK,
    height: MARK,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MARK / 2,
    borderWidth: 1,
    borderColor: ON_ART,
    backgroundColor: color,
  }),
  controls: { flexDirection: 'row', alignItems: 'center', gap: theme.space.md },
  play: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: MIN_TOUCH / 2,
    backgroundColor: theme.colors.accent,
  },
  readout: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: theme.space.md },
  clock: {
    fontSize: theme.font.title,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: theme.colors.text,
  },
  lead: (color: string) => ({ fontSize: theme.font.small, fontWeight: '700', color }),
  strip: {
    height: 64,
    marginHorizontal: -theme.space.md,
    backgroundColor: theme.colors.raised,
  },
  track: (width: number) => ({ width, height: 64 }),
  tick: (major: boolean, left: number) => ({
    position: 'absolute',
    left,
    top: major ? 20 : 27,
    width: 1,
    height: major ? 24 : 10,
    backgroundColor: theme.colors.border,
  }),
  tickLabel: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 28,
    fontSize: theme.font.caption,
    fontVariant: ['tabular-nums'],
    color: theme.colors.textMuted,
  },
  // Blue's moments sit above the middle line and red's below; objectives are larger.
  pip: (color: string, objective: boolean, above: boolean, left: number) => {
    const side = objective ? 10 : 6;
    return {
      position: 'absolute',
      left: left - side / 2,
      top: above ? 12 - side / 2 : 52 - side / 2,
      width: side,
      height: side,
      borderRadius: objective ? 2 : side / 2,
      backgroundColor: color,
    };
  },
  playhead: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    width: 2,
    marginLeft: -1,
    backgroundColor: theme.colors.accent,
  },
  feed: { gap: theme.space.sm, minHeight: 4 * 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space.sm, minHeight: 20 },
  rowTime: {
    width: 44,
    fontSize: theme.font.small,
    fontVariant: ['tabular-nums'],
    color: theme.colors.textMuted,
  },
  rowText: { flex: 1, fontSize: theme.font.small, color: theme.colors.text },
}));

export { eventsDuring, goldLead, onMap, ReplaySection };
