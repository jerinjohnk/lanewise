// A champion as a tall art card: the picture, a gold hairline frame and the name over a
// scrim. Used wherever champions are browsed.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';

import { PressableScale } from '@/components/ui/pressable-scale';
import { cardArt } from '@/lib/ddragon';
import { ART_CLEAR, ART_SCRIM, ON_ART } from '@/theme/tokens';

// The card art's own proportions (308×560).
const ASPECT = 560 / 308;

type Props = {
  // The champion's key ("22"), handed back on press.
  id: string;
  // Its Data Dragon id ("Ashe"), which names the art file.
  image: string;
  name: string;
  width: number;
  testID?: string;
  onPress: (id: string) => void;
};

const ChampionCard = ({ id, image, name, width, testID, onPress }: Props) => {
  const { theme } = useUnistyles();
  const height = Math.round(width * ASPECT);
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={name}
      haptic
      onPress={() => {
        onPress(id);
      }}
    >
      <LinearGradient
        colors={[theme.colors.frameFrom, theme.colors.frameTo]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.frame, { width, height }]}
      >
        <View style={styles.inner}>
          <Image
            source={cardArt(image)}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="top"
            recyclingKey={image}
            transition={160}
            cachePolicy="memory-disk"
          />
          <LinearGradient colors={[ART_CLEAR, ART_SCRIM]} style={styles.scrim} />
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
        </View>
      </LinearGradient>
    </PressableScale>
  );
};

const styles = StyleSheet.create((theme) => ({
  frame: { padding: 1, borderRadius: theme.radius.md },
  inner: {
    flex: 1,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: theme.radius.md - 1,
    backgroundColor: theme.colors.raised,
  },
  scrim: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%' },
  name: {
    padding: theme.space.sm,
    fontSize: theme.font.small,
    fontFamily: theme.family.display,
    fontWeight: '700',
    textAlign: 'center',
    color: ON_ART,
  },
}));

export { ChampionCard };
