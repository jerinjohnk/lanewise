// The servers a player can be on. `id` is what the API routes by; `tag` is the default
// tagline most players on that server have, used as the placeholder in search.
type Platform = { id: string; name: string; short: string };

const PLATFORMS: readonly Platform[] = [
  { id: 'na1', name: 'North America', short: 'NA' },
  { id: 'euw1', name: 'Europe West', short: 'EUW' },
  { id: 'eun1', name: 'Europe Nordic & East', short: 'EUNE' },
  { id: 'kr', name: 'Korea', short: 'KR' },
  { id: 'br1', name: 'Brazil', short: 'BR' },
  { id: 'la1', name: 'Latin America North', short: 'LAN' },
  { id: 'la2', name: 'Latin America South', short: 'LAS' },
  { id: 'oc1', name: 'Oceania', short: 'OCE' },
  { id: 'jp1', name: 'Japan', short: 'JP' },
  { id: 'tr1', name: 'Türkiye', short: 'TR' },
  { id: 'me1', name: 'Middle East', short: 'ME' },
  { id: 'ru', name: 'Russia', short: 'RU' },
  { id: 'sg2', name: 'Southeast Asia', short: 'SEA' },
  { id: 'tw2', name: 'Taiwan', short: 'TW' },
  { id: 'vn2', name: 'Vietnam', short: 'VN' },
];

const DEFAULT_PLATFORM = 'na1';

const platformShort = (id: string) => PLATFORMS.find((p) => p.id === id)?.short ?? id.toUpperCase();

export { DEFAULT_PLATFORM, PLATFORMS, platformShort };
