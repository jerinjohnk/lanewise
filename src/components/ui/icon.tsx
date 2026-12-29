// The app's icons: a handful of stroked shapes drawn with react-native-svg, so there is
// no icon font to load and each one takes the colour it is given.
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type IconName =
  | 'search'
  | 'trophy'
  | 'calendar'
  | 'sliders'
  | 'chevronRight'
  | 'chevronLeft'
  | 'close'
  | 'flame'
  | 'globe'
  | 'arrowUp'
  | 'arrowDown'
  | 'check'
  | 'shield'
  | 'share'
  | 'lock'
  | 'play'
  | 'pause'
  | 'swords'
  | 'tower';

type Props = { name: IconName; color: ColorValue; size?: number };

const Icon = ({ name, color, size = 22 }: Props) => {
  const stroke = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'search' ? (
        <>
          <Circle cx={11} cy={11} r={7} {...stroke} />
          <Path d="M16.5 16.5L21 21" {...stroke} />
        </>
      ) : null}
      {name === 'trophy' ? (
        <Path
          d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7"
          {...stroke}
        />
      ) : null}
      {name === 'calendar' ? (
        <>
          <Rect x={4} y={5} width={16} height={15} rx={2} {...stroke} />
          <Path d="M4 10h16M8 3v4M16 3v4" {...stroke} />
        </>
      ) : null}
      {name === 'sliders' ? (
        <>
          <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" {...stroke} />
          <Circle cx={16} cy={7} r={2} {...stroke} />
          <Circle cx={8} cy={17} r={2} {...stroke} />
        </>
      ) : null}
      {name === 'chevronRight' ? <Path d="M9 6l6 6-6 6" {...stroke} /> : null}
      {name === 'chevronLeft' ? <Path d="M15 6l-6 6 6 6" {...stroke} /> : null}
      {name === 'close' ? <Path d="M6 6l12 12M18 6L6 18" {...stroke} /> : null}
      {name === 'flame' ? (
        <Path
          d="M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.5.5-2.5 1.5-3.5C10 9.5 11.5 7 12 3z"
          {...stroke}
        />
      ) : null}
      {name === 'globe' ? (
        <>
          <Circle cx={12} cy={12} r={9} {...stroke} />
          <Path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" {...stroke} />
        </>
      ) : null}
      {name === 'arrowUp' ? <Path d="M12 19V5M6 11l6-6 6 6" {...stroke} /> : null}
      {name === 'arrowDown' ? <Path d="M12 5v14M6 13l6 6 6-6" {...stroke} /> : null}
      {name === 'shield' ? (
        <Path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6l7-3zM12 8v8" {...stroke} />
      ) : null}
      {name === 'share' ? (
        <Path
          d="M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7"
          {...stroke}
        />
      ) : null}
      {name === 'lock' ? (
        <>
          <Rect x={5} y={11} width={14} height={10} rx={2} {...stroke} />
          <Path d="M8 11V8a4 4 0 0 1 8 0v3" {...stroke} />
        </>
      ) : null}
      {name === 'play' ? <Path d="M8 5l11 7-11 7V5z" {...stroke} /> : null}
      {name === 'pause' ? <Path d="M8 5v14M16 5v14" {...stroke} /> : null}
      {name === 'swords' ? (
        <Path
          d="M5 4l10 10M4 4h3M4 4v3M13 16l3-3M17 20l-3-3M19 4L9 14M20 4h-3M20 4v3M11 16l-3-3M7 20l3-3"
          {...stroke}
        />
      ) : null}
      {name === 'tower' ? (
        <Path d="M7 4h2v2h2V4h2v2h2V4h2v5l-2 2v7h2v2H7v-2h2v-7L7 9V4z" {...stroke} />
      ) : null}
      {name === 'check' ? <Path d="M5 12.5l4.5 4.5L19 7" {...stroke} /> : null}
    </Svg>
  );
};

export { Icon };
export type { IconName };
