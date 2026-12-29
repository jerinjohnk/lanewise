// One finished game: the score, both teams compared stat by stat, and the scoreboard.
import { useQuery } from '@tanstack/react-query';
import { useIsFocused, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import type { MatchDetail, Participant } from '@/api/riot';
import { ErrorView } from '@/components/feedback/error-view';
import { SkeletonList } from '@/components/feedback/skeleton-list';
import { describeError, OFFLINE } from '@/lib/describe-error';
import { duration, queueName, timeAgo } from '@/lib/format';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { matchOptions, staticDataOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';

import { BuildSection } from './build-section';
import { CompareBar } from './compare-bar';
import { ReplaySection } from './replay-section';
import { ScoreboardRow } from './scoreboard-row';

const BLUE = 100;
const STATS = ['kills', 'gold', 'damage', 'vision', 'towers', 'dragons', 'barons'] as const;

type BodyProps = { match: MatchDetail; platform: string; focus: string | undefined };

const MatchBody = ({ match, platform, focus }: BodyProps) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: assets } = useQuery(staticDataOptions());
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withDelay(150, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) })),
    );
  }, [progress]);

  const blue = match.teams.find((team) => team.id === BLUE) ?? match.teams[0];
  const red = match.teams.find((team) => team.id !== BLUE) ?? match.teams[1];
  const me = focus ? match.participants.find((p) => p.puuid === focus) : undefined;
  const myTeam = me ? match.teams.find((team) => team.id === me.teamId) : undefined;
  const topDamage = Math.max(1, ...match.participants.map((p) => p.damage));

  const openPlayer = (player: Participant) => {
    router.push({
      pathname: '/player/[platform]/[puuid]',
      params: { platform, puuid: player.puuid },
    });
  };

  if (!blue || !red) {
    return null;
  }

  const headline = myTeam
    ? t(myTeam.win ? 'match.victory' : 'match.defeat')
    : t(blue.win ? 'match.blue' : 'match.red');

  return (
    <ScrollView
      testID={TEST_IDS.match.screen}
      style={styles.root}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Animated.View entering={FadeInDown.duration(300)} style={styles.card}>
        <Text
          testID={TEST_IDS.match.resultText}
          style={myTeam ? styles.headline(myTeam.win) : styles.headlineNeutral}
        >
          {headline}
        </Text>
        <View style={styles.score}>
          <Text style={styles.scoreBlue}>{blue.kills}</Text>
          <Text style={styles.scoreDash}>–</Text>
          <Text style={styles.scoreRed}>{red.kills}</Text>
        </View>
        <Text style={styles.meta}>
          {[queueName(match.queueId), duration(match.durationSec), timeAgo(match.endedAt)].join(
            ' · ',
          )}
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(80).duration(300)} style={styles.card}>
        <Text style={styles.heading} accessibilityRole="header">
          {t('match.compare')}
        </Text>
        {STATS.map((stat) => (
          <CompareBar
            key={stat}
            label={t(`match.stat.${stat}`)}
            blue={blue[stat]}
            red={red[stat]}
            progress={progress}
          />
        ))}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(140).duration(300)}>
        <BuildSection match={match} platform={platform} assets={assets} focus={focus} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(180).duration(300)}>
        <ReplaySection match={match} platform={platform} assets={assets} />
      </Animated.View>

      {[blue, red].map((team, teamIndex) => (
        <Animated.View
          key={team.id}
          entering={FadeInDown.delay(200 + teamIndex * 80).duration(300)}
          style={styles.board}
        >
          <View style={styles.boardHead}>
            <Text style={team.id === BLUE ? styles.teamBlue : styles.teamRed}>
              {t(team.id === BLUE ? 'match.blue' : 'match.red')}
            </Text>
            <Text style={styles.meta}>{t(team.win ? 'match.victory' : 'match.defeat')}</Text>
          </View>
          {match.participants
            .filter((p) => p.teamId === team.id)
            .map((player, index) => (
              <ScoreboardRow
                // By position: bots in a co-op game all share one puuid.
                key={index}
                player={player}
                assets={assets}
                damageShare={player.damage / topDamage}
                side={team.id === BLUE ? 'blue' : 'red'}
                highlighted={player.puuid === focus}
                testID={testIdFor(TEST_IDS.match.playerItem, teamIndex * 5 + index)}
                onPress={openPlayer}
              />
            ))}
        </Animated.View>
      ))}
    </ScrollView>
  );
};

const MatchScreen = () => {
  const params = useLocalSearchParams<{ platform: string; id: string; focus?: string }>();
  const isOnline = useIsOnline();
  const isFocused = useIsFocused();
  const query = useQuery({ ...matchOptions(params.platform, params.id), subscribed: isFocused });

  if (query.data) {
    return <MatchBody match={query.data} platform={params.platform} focus={params.focus} />;
  }
  if (query.isPending && isOnline) {
    return <SkeletonList />;
  }
  return (
    <ErrorView
      problem={query.isPending ? OFFLINE : describeError(query.error, isOnline)}
      onRetry={() => {
        query.refetch();
      }}
      testID={TEST_IDS.match.errorScreen}
    />
  );
};

const styles = StyleSheet.create((theme) => {
  const card = {
    gap: theme.space.md,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
  } as const;
  const score = {
    fontSize: theme.font.display + 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  } as const;
  const team = { fontSize: theme.font.body, fontWeight: '800' } as const;
  return {
    root: { flex: 1, backgroundColor: theme.colors.background },
    content: { padding: theme.space.md, paddingBottom: theme.space.xl, gap: theme.space.md },
    card,
    headline: (win: boolean) => ({
      fontSize: theme.font.title,
      fontWeight: '800',
      textAlign: 'center',
      color: win ? theme.colors.win : theme.colors.loss,
    }),
    headlineNeutral: {
      fontSize: theme.font.title,
      fontWeight: '800',
      textAlign: 'center',
      color: theme.colors.text,
    },
    score: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.space.md,
    },
    scoreBlue: { ...score, color: theme.colors.win },
    scoreRed: { ...score, color: theme.colors.loss },
    scoreDash: { fontSize: theme.font.title, color: theme.colors.textMuted },
    meta: { fontSize: theme.font.small, color: theme.colors.textMuted, textAlign: 'center' },
    heading: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
    board: {
      borderRadius: theme.radius.lg,
      overflow: 'hidden',
      paddingBottom: theme.space.xs,
      backgroundColor: theme.colors.surface,
    },
    boardHead: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: theme.space.md,
      paddingBottom: theme.space.xs,
    },
    teamBlue: { ...team, color: theme.colors.win },
    teamRed: { ...team, color: theme.colors.loss },
  };
});

export { MatchScreen };
