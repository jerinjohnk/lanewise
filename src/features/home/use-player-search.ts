// Looks a player up by Riot ID and opens their profile. A one-off action started by the
// user, so its pending and error state live here and not in a mounted query.
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';

import { fetchProfileByRiotId } from '@/api/riot';
import { describeError } from '@/lib/describe-error';
import { profileOptions, riotKeys } from '@/queries/riot';
import { useIsOnline } from '@/queries/use-is-online';
import { usePlatform, usePlayerActions } from '@/store/hooks';

type SearchError = 'format' | 'notFound' | 'offline' | 'busy' | 'generic';

// "Name#TAG": a 3–16 character name and a 3–5 character tag.
const parseRiotId = (text: string) => {
  const [name, tag, ...rest] = text.split('#').map((part) => part.trim());
  if (!name || !tag || rest.length > 0) {
    return null;
  }
  if (name.length < 3 || name.length > 16 || !/^[\p{L}\p{N}]{3,5}$/u.test(tag)) {
    return null;
  }
  return { gameName: name, tagLine: tag };
};

const usePlayerSearch = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const isOnline = useIsOnline();
  const platform = usePlatform();
  const { viewed } = usePlayerActions();
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<SearchError | null>(null);
  // The keyboard's search key can fire again while a lookup runs; state would lag a render.
  const inFlight = useRef(false);

  const clearError = () => {
    setError(null);
  };

  const submit = async (text: string) => {
    if (inFlight.current) {
      return;
    }
    const id = parseRiotId(text);
    if (!id) {
      setError('format');
      return;
    }
    if (!isOnline) {
      setError('offline');
      return;
    }
    setError(null);
    inFlight.current = true;
    setIsSearching(true);
    try {
      // fetchQuery: a second search for the same ID within two minutes costs no request.
      const profile = await queryClient.fetchQuery({
        queryKey: [
          ...riotKeys.all,
          'lookup',
          platform,
          id.gameName.toLowerCase(),
          id.tagLine.toLowerCase(),
        ],
        queryFn: ({ signal }) => fetchProfileByRiotId(platform, id.gameName, id.tagLine, signal),
        staleTime: 2 * 60_000,
        retry: false,
      });
      // The profile screen reads the same data under its own key: it opens fully drawn.
      queryClient.setQueryData(profileOptions(platform, profile.puuid).queryKey, profile);
      viewed({
        puuid: profile.puuid,
        platform,
        gameName: profile.gameName,
        tagLine: profile.tagLine,
        profileIconId: profile.profileIconId,
      });
      router.push({
        pathname: '/player/[platform]/[puuid]',
        params: { platform, puuid: profile.puuid },
      });
    } catch (caught) {
      const { kind } = describeError(caught, isOnline);
      if (kind === 'notFound' || kind === 'offline' || kind === 'busy') {
        setError(kind);
      } else {
        setError('generic');
      }
    } finally {
      inFlight.current = false;
      setIsSearching(false);
    }
  };

  return { submit, isSearching, error, clearError, platform };
};

export { parseRiotId, usePlayerSearch };
