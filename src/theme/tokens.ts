// Design tokens: the only place a colour, space or radius is written as a literal.
import { Platform } from 'react-native';

const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
const radius = { sm: 6, md: 12, lg: 20, pill: 999 } as const;
const font = { caption: 11, small: 13, body: 16, title: 22, display: 34 } as const;

// Headings are set in the system serif: the engraved, classical look of the game's own
// lettering without shipping a font file.
const family = { display: Platform.select({ ios: 'Georgia', default: 'serif' }) } as const;

// The palette follows the game's own: ink-blue darks, parchment lights, and gold as the
// one accent, with hextech teal for highlights. Every text pair passes WCAG AA.
const light = {
  colors: {
    background: '#F3EFE6',
    surface: '#FFFDF8',
    raised: '#E8E1D2',
    text: '#0A1428',
    textMuted: '#5F5B52',
    accent: '#85631A',
    onAccent: '#FFFDF8',
    highlight: '#0A7C89',
    win: '#1D5FD1',
    loss: '#C7323F',
    gold: '#8F6A0E',
    danger: '#B3261E',
    border: '#DAD2BF',
    // The fine gold line around framed cards, and its two gradient stops.
    frameFrom: '#C8AA6E',
    frameTo: '#E9DFC6',
  },
  space,
  radius,
  font,
  family,
} as const;

const dark = {
  colors: {
    background: '#010A13',
    surface: '#0A1522',
    raised: '#15212F',
    text: '#F0E6D2',
    textMuted: '#A09B8C',
    accent: '#C8AA6E',
    onAccent: '#0A0F16',
    highlight: '#0AC8B9',
    win: '#5AA5FF',
    loss: '#FF6474',
    gold: '#F0C75E',
    danger: '#FF8A80',
    border: '#1E2A38',
    frameFrom: '#C8AA6E',
    frameTo: '#463714',
  },
  space,
  radius,
  font,
  family,
} as const;

// Rank tiers have their own colours in the game. Used for rings, stripes and gradients on
// both themes, always behind or beside text and never as a text colour.
const TIER_COLORS: Record<string, string> = {
  IRON: '#6B6660',
  BRONZE: '#A8683E',
  SILVER: '#8C9AA6',
  GOLD: '#D6A23A',
  PLATINUM: '#3BA7A0',
  EMERALD: '#2FA866',
  DIAMOND: '#5B7FE8',
  MASTER: '#A95FD6',
  GRANDMASTER: '#D9534F',
  CHALLENGER: '#E8C56A',
};
const UNRANKED_COLOR = '#5A6675';

// Text on a tier colour: the tiers are mid-tones, so near-black passes on all of them.
const ON_TIER = '#0B0D10';

const tierColor = (tier: string | undefined) => TIER_COLORS[tier ?? ''] ?? UNRANKED_COLOR;

// Over artwork (splash art, wallpapers) the colours are fixed: the picture, not the
// theme, is the background.
const ON_ART = '#F8F3E6';
const ART_SCRIM = 'rgba(1, 10, 19, 0.72)';
const ART_CLEAR = 'rgba(1, 10, 19, 0)';

// Touch targets are at least this tall and wide.
const MIN_TOUCH = 44;

// The space between a page's content and the window's edge.
const PAGE_PADDING = 16;
// Reading columns stop growing here; on a tablet the rest is margin.
const CONTENT_MAX = 760;
// For a ScrollView's content: fill a phone, sit centred in a wider window.
const COLUMN = { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' } as const;

export {
  ART_CLEAR,
  ART_SCRIM,
  COLUMN,
  CONTENT_MAX,
  dark,
  light,
  MIN_TOUCH,
  ON_ART,
  ON_TIER,
  PAGE_PADDING,
  tierColor,
};
