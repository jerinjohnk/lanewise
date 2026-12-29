// How much room the window gives. Everything here reads the window, not the screen, so an
// iPad in split view or a folded phone gets the phone layout.
import * as ScreenOrientation from 'expo-screen-orientation';
import { useEffect } from 'react';
import { Dimensions, useWindowDimensions } from 'react-native';
import type { ScaledSize } from 'react-native';

import { CONTENT_MAX, PAGE_PADDING } from '@/theme/tokens';

// Android's own line between a phone layout and a tablet or unfolded-foldable one.
const WIDE_MIN = 600;
// Art cards stay near phone size: a wider window gets more columns, not bigger cards.
const CARD_TARGET = 132;
const CARD_GAP = 8;

const columnsFor = (width: number) =>
  Math.max(3, Math.floor((width - PAGE_PADDING * 2 + CARD_GAP) / (CARD_TARGET + CARD_GAP)));

const useLayout = () => {
  const { width, height } = useWindowDimensions();
  // Reading columns stop growing at CONTENT_MAX; `inset` is what a full-width list adds on
  // each side to centre its rows in such a column.
  const inset = Math.max(0, (width - CONTENT_MAX) / 2);
  return { width, height, wide: width >= WIDE_MIN, inset, columns: columnsFor(width) };
};

// Phones stay upright; tablets and unfolded foldables rotate freely. A foldable moves
// between the two as it opens and closes, so this follows the screen it is on now.
const useOrientationPolicy = () => {
  useEffect(() => {
    const apply = ({ screen }: { screen: ScaledSize }) => {
      const roomy = Math.min(screen.width, screen.height) >= WIDE_MIN;
      const done = roomy
        ? ScreenOrientation.unlockAsync()
        : ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
      // Not every device can lock; the layout works either way.
      done.catch(() => {});
    };
    apply({ screen: Dimensions.get('screen') });
    const subscription = Dimensions.addEventListener('change', apply);
    return () => {
      subscription.remove();
    };
  }, []);
};

export { CARD_GAP, columnsFor, useLayout, useOrientationPolicy, WIDE_MIN };
