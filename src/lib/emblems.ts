// Riot's ranked crests, one per tier, shipped with the app (they are not on the image CDN).
import type { ImageSource } from 'expo-image';

const EMBLEMS: Record<string, ImageSource> = {
  IRON: require('../../assets/emblems/iron.png'),
  BRONZE: require('../../assets/emblems/bronze.png'),
  SILVER: require('../../assets/emblems/silver.png'),
  GOLD: require('../../assets/emblems/gold.png'),
  PLATINUM: require('../../assets/emblems/platinum.png'),
  EMERALD: require('../../assets/emblems/emerald.png'),
  DIAMOND: require('../../assets/emblems/diamond.png'),
  MASTER: require('../../assets/emblems/master.png'),
  GRANDMASTER: require('../../assets/emblems/grandmaster.png'),
  CHALLENGER: require('../../assets/emblems/challenger.png'),
};

const rankEmblem = (tier: string | undefined) => (tier ? EMBLEMS[tier.toUpperCase()] : undefined);

export { rankEmblem };
