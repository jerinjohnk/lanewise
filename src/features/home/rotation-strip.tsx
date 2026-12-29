// This week's free champions as a strip of art cards. Each opens the champion.
import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { StaticData } from '@/api/riot';
import { ChampionCard } from '@/components/ui/champion-card';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { rotationOptions } from '@/queries/riot';
import { usePlatform } from '@/store/hooks';

const CARD = 116;
const keyExtractor = (id: number) => String(id);

const RotationStrip = ({ assets }: { assets: StaticData | undefined }) => {
  const { t } = useTranslation();
  const router = useRouter();
  const platform = usePlatform();
  const { data } = useQuery({
    ...rotationOptions(platform),
    select: (rotation) => rotation.freeChampionIds,
  });

  const open = (key: string) => {
    router.push({ pathname: '/champion/[key]', params: { key } });
  };

  // Nice to have: with no data (first load, offline, failed) the section is simply absent.
  if (!data || data.length === 0 || !assets) {
    return null;
  }

  return (
    <View style={styles.root}>
      <Text style={styles.heading} accessibilityRole="header">
        {t('home.rotation')}
      </Text>
      <FlashList
        horizontal
        data={data}
        keyExtractor={keyExtractor}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
        style={styles.bleed}
        renderItem={({ item, index }) => {
          const champion = assets.champions[String(item)];
          return champion ? (
            <View style={styles.item}>
              <ChampionCard
                id={String(item)}
                image={champion.image}
                name={champion.name}
                width={CARD}
                testID={testIdFor(TEST_IDS.home.rotationItem, index)}
                onPress={open}
              />
            </View>
          ) : null;
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { gap: theme.space.sm },
  heading: {
    fontSize: theme.font.title,
    fontFamily: theme.family.display,
    fontWeight: '700',
    color: theme.colors.text,
  },
  // The strip runs to the screen edges while the heading keeps the page margin.
  bleed: { marginHorizontal: -theme.space.md },
  content: { paddingHorizontal: theme.space.md },
  item: { marginRight: theme.space.sm + theme.space.xs },
}));

export { RotationStrip };
