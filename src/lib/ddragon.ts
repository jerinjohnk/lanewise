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

export { championIcon, championName, itemIcon, profileIcon };
