// Design tokens: the only place a colour, space or radius is written as a literal.
const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
const radius = { sm: 6, md: 12, lg: 20, pill: 999 } as const;
const font = { caption: 11, small: 13, body: 16, title: 22, display: 34 } as const;

const light = {
  colors: {
    background: '#F4F6F8',
    surface: '#FFFFFF',
    raised: '#E8ECF1',
    text: '#0E141B',
    textMuted: '#5A6675',
    accent: '#0B8377',
    onAccent: '#FFFFFF',
    win: '#1F6FEB',
    loss: '#D43A4B',
    gold: '#9A6C05',
    danger: '#C62828',
    border: '#DDE2E8',
  },
  space,
  radius,
  font,
} as const;

const dark = {
  colors: {
    background: '#090D13',
    surface: '#121822',
    raised: '#1C2533',
    text: '#EEF2F6',
    textMuted: '#8D9AAB',
    accent: '#3DD6C6',
    onAccent: '#04211D',
    win: '#5AA5FF',
    loss: '#FF6474',
    gold: '#E9B949',
    danger: '#FF8A80',
    border: '#232C3A',
  },
  space,
  radius,
  font,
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

// Touch targets are at least this tall and wide.
const MIN_TOUCH = 44;

export { dark, light, MIN_TOUCH, ON_TIER, tierColor };
