// Number and time formatting shared by every screen.

const compact = (value: number) => {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 10_000) {
    return `${Math.round(value / 1000)}k`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }
  return String(Math.round(value));
};

const duration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const timeAgo = (then: number, now: number = Date.now()) => {
  const diff = Math.max(0, now - then);
  if (diff < HOUR) {
    return `${Math.max(1, Math.round(diff / MINUTE))}m ago`;
  }
  if (diff < DAY) {
    return `${Math.round(diff / HOUR)}h ago`;
  }
  if (diff < 30 * DAY) {
    return `${Math.round(diff / DAY)}d ago`;
  }
  return `${Math.round(diff / (30 * DAY))}mo ago`;
};

// A perfect game has no deaths: the ratio is then just kills + assists.
const kdaRatio = (kills: number, deaths: number, assists: number) =>
  (kills + assists) / Math.max(1, deaths);

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

const winRate = (wins: number, losses: number) => (wins + losses > 0 ? wins / (wins + losses) : 0);

const QUEUES: Record<number, string> = {
  400: 'Normal Draft',
  420: 'Ranked Solo',
  430: 'Normal Blind',
  440: 'Ranked Flex',
  450: 'ARAM',
  480: 'Swiftplay',
  490: 'Quickplay',
  700: 'Clash',
  1700: 'Arena',
  1900: 'URF',
};

const queueName = (queueId: number) => QUEUES[queueId] ?? 'Game';

const POSITIONS: Record<string, string> = {
  TOP: 'Top',
  JUNGLE: 'Jungle',
  MIDDLE: 'Mid',
  BOTTOM: 'Bot',
  UTILITY: 'Support',
};

const positionName = (position: string) => POSITIONS[position] ?? '';

const titleCase = (word: string) => word.charAt(0) + word.slice(1).toLowerCase();

// Master and above have no divisions.
const rankLabel = (tier: string, division: string) =>
  ['MASTER', 'GRANDMASTER', 'CHALLENGER'].includes(tier)
    ? titleCase(tier)
    : `${titleCase(tier)} ${division}`;

const countdown = (target: number, now: number = Date.now()) => {
  const diff = target - now;
  if (diff <= 0) {
    return 'Started';
  }
  const days = Math.floor(diff / DAY);
  const hours = Math.floor((diff % DAY) / HOUR);
  return days > 0 ? `in ${days}d ${hours}h` : `in ${Math.max(1, hours)}h`;
};

export {
  compact,
  countdown,
  duration,
  kdaRatio,
  percent,
  positionName,
  queueName,
  rankLabel,
  timeAgo,
  titleCase,
  winRate,
};
