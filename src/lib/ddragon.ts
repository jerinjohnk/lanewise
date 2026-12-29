// Image URLs on Riot's public Data Dragon CDN. `version` comes from the static-data query;
// until it has loaded there is no URL, and expo-image shows the placeholder background.
import type { StaticData } from '@/api/riot';

const CDN = 'https://ddragon.leagueoflegends.com/cdn';

const championIcon = (assets: StaticData | undefined, championId: number) => {
  const champion = assets?.champions[String(championId)];
  return assets && champion ? `${CDN}/${assets.version}/img/champion/${champion.image}.png` : null;
};

const championName = (assets: StaticData | undefined, championId: number) =>
  assets?.champions[String(championId)]?.name ?? '';

const profileIcon = (assets: StaticData | undefined, iconId: number) =>
  assets ? `${CDN}/${assets.version}/img/profileicon/${iconId}.png` : null;

const itemIcon = (assets: StaticData | undefined, itemId: number) =>
  assets && itemId > 0 ? `${CDN}/${assets.version}/img/item/${itemId}.png` : null;

// Artwork is not versioned. `image` is the champion's Data Dragon id; skin 0 is the
// default look.
// Wide splash art, 1215×717.
const splashArt = (image: string, skin = 0) => `${CDN}/img/champion/splash/${image}_${skin}.jpg`;
// Tall card art, 308×560.
const cardArt = (image: string, skin = 0) => `${CDN}/img/champion/loading/${image}_${skin}.jpg`;

// The minimap for a map id (11 is Summoner's Rift), 512×512.
const mapImage = (assets: StaticData | undefined, mapId: number) =>
  assets ? `${CDN}/${assets.version}/img/map/map${mapId}.png` : null;

const abilityIcon = (version: string, file: string) => `${CDN}/${version}/img/spell/${file}`;
const passiveIcon = (version: string, file: string) => `${CDN}/${version}/img/passive/${file}`;

export {
  abilityIcon,
  cardArt,
  championIcon,
  championName,
  itemIcon,
  mapImage,
  passiveIcon,
  profileIcon,
  splashArt,
};
