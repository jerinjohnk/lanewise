// A square or round image from the CDN on a themed placeholder. Unistyles restyles React
// Native's own views on a theme change, not third-party ones, so the themed background
// sits on the View and the image gets a fixed style.
import { Image } from 'expo-image';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

type Props = {
  uri: string | null;
  size: number;
  round?: boolean;
  // In a recycling list: tells expo-image the row now shows something else.
  recyclingKey?: string;
  accessibilityLabel?: string;
};

const RemoteIcon = ({ uri, size, round = false, recyclingKey, accessibilityLabel }: Props) => (
  <View
    style={styles.box(size, round)}
    accessible={Boolean(accessibilityLabel)}
    accessibilityRole={accessibilityLabel ? 'image' : undefined}
    accessibilityLabel={accessibilityLabel}
  >
    {uri ? (
      <Image
        source={uri}
        style={{ width: size, height: size }}
        contentFit="cover"
        recyclingKey={recyclingKey}
        transition={120}
        cachePolicy="memory-disk"
      />
    ) : null}
  </View>
);

const styles = StyleSheet.create((theme) => ({
  box: (size: number, round: boolean) => ({
    width: size,
    height: size,
    borderRadius: round ? size / 2 : Math.max(4, Math.round(size / 6)),
    overflow: 'hidden',
    backgroundColor: theme.colors.raised,
  }),
}));

export { RemoteIcon };
