// This week's free champions, in a strip that scrolls sideways.
import { FlashList } from '@shopify/flash-list';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import type { StaticData } from '@/api/riot';
import { RemoteIcon } from '@/components/ui/remote-icon';
import { championIcon, championName } from '@/lib/ddragon';
import { TEST_IDS, testIdFor } from '@/lib/test-ids';
import { rotationOptions } from '@/queries/riot';
import { usePlatform } from '@/store/hooks';

const ICON = 60;
const keyExtractor = (id: number) => String(id);

const RotationStrip = ({ assets }: { assets: StaticData | undefined }) => {
  const { t } = useTranslation();
  const platform = usePlatform();
  const { data } = useQuery({
    ...rotationOptions(platform),
    select: (rotation) => rotation.freeChampionIds,
  });

  // Nice to have: with no data (first load, offline, failed) the section is simply absent.
  if (!data || data.length === 0) {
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
        renderItem={({ item, index }) => (
          <View style={styles.item} testID={testIdFor(TEST_IDS.home.rotationItem, index)}>
            <RemoteIcon
              uri={championIcon(assets, item)}
              size={ICON}
              accessibilityLabel={championName(assets, item)}
            />
            <Text style={styles.name} numberOfLines={1}>
              {championName(assets, item)}
            </Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create((theme) => ({
  root: { gap: theme.space.sm },
  heading: { fontSize: theme.font.title, fontWeight: '700', color: theme.colors.text },
  // The strip runs to the screen edges while the heading keeps the page margin.
  bleed: { marginHorizontal: -theme.space.md },
  content: { paddingHorizontal: theme.space.md },
  item: { width: ICON, marginRight: theme.space.md, gap: theme.space.xs, alignItems: 'center' },
  name: { fontSize: theme.font.caption, color: theme.colors.textMuted },
}));

export { RotationStrip };
