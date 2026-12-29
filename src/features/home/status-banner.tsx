// Shown only while Riot reports an incident or maintenance on the chosen server.
import { useQuery } from '@tanstack/react-query';
import { Text } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { StyleSheet } from 'react-native-unistyles';

import { TEST_IDS } from '@/lib/test-ids';
import { statusOptions } from '@/queries/riot';
import { usePlatform } from '@/store/hooks';

const StatusBanner = () => {
  const platform = usePlatform();
  const { data } = useQuery({
    ...statusOptions(platform),
    select: (status) => status.notices[0],
  });

  if (!data) {
    return null;
  }
  return (
    <Animated.View entering={FadeInDown.duration(240)} style={styles.banner}>
      <Text style={styles.title} testID={TEST_IDS.home.statusText}>
        {data.title}
      </Text>
      {data.detail ? (
        <Text style={styles.detail} numberOfLines={3}>
          {data.detail}
        </Text>
      ) : null}
    </Animated.View>
  );
};

const styles = StyleSheet.create((theme) => ({
  banner: {
    gap: theme.space.xs,
    padding: theme.space.md,
    borderRadius: theme.radius.lg,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.gold,
    backgroundColor: theme.colors.surface,
  },
  title: { fontSize: theme.font.body, fontWeight: '700', color: theme.colors.text },
  detail: { fontSize: theme.font.small, color: theme.colors.textMuted },
}));

export { StatusBanner };
