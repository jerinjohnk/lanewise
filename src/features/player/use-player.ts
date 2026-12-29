// One hook per screen boils the query down to one `phase`, so every state is decided in
// one place.
import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';

import { describeError, OFFLINE } from '@/lib/describe-error';
import { profileOptions } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';
import { usePlayerActions } from '@/store/hooks';

const usePlayer = (platform: string, puuid: string) => {
  const isFocused = useIsFocused();
  const isOnline = useIsOnline();
  const { viewed } = usePlayerActions();

  const query = useQuery({
    ...profileOptions(platform, puuid),
    // A profile that stays mounted under a match screen stops re-rendering while covered.
    subscribed: isFocused,
  });
  const profile = query.data;

  // However the profile was reached (search, ladder, scoreboard, deep link), it becomes
  // the newest recent. The store ignores a repeat, so a refetch re-renders nobody.
  useEffect(() => {
    if (profile) {
      viewed({
        puuid: profile.puuid,
        platform,
        gameName: profile.gameName,
        tagLine: profile.tagLine,
        profileIconId: profile.profileIconId,
      });
    }
  }, [profile, platform, viewed]);

  const retry = () => {
    query.refetch();
  };

  if (query.isPending) {
    // Offline with nothing saved: the query is paused, not failed, and would show a
    // skeleton for as long as the device stays offline.
    return isOnline
      ? ({ phase: 'loading' } as const)
      : ({ phase: 'blocked', problem: OFFLINE, retry } as const);
  }
  // Never replace data with an error.
  if (!profile) {
    return { phase: 'blocked', problem: describeError(query.error, isOnline), retry } as const;
  }

  let status: 'offline' | 'refreshFailed' | null = null;
  if (!isOnline) {
    status = 'offline';
  } else if (query.isRefetchError) {
    status = 'refreshFailed';
  }

  return { phase: 'ready', profile, status, refetch: query.refetch } as const;
};

export { usePlayer };
