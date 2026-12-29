import {
  compact,
  countdown,
  duration,
  kdaRatio,
  percent,
  queueName,
  rankLabel,
  timeAgo,
  winRate,
} from './format';

const HOUR = 3_600_000;

describe('format', () => {
  it('shortens large numbers', () => {
    expect(compact(950)).toBe('950');
    expect(compact(1250)).toBe('1.3k');
    expect(compact(28400)).toBe('28k');
    expect(compact(2_400_000)).toBe('2.4M');
  });

  it('formats a game length', () => {
    expect(duration(1805)).toBe('30:05');
  });

  it('says how long ago in the largest sensible unit', () => {
    const now = 100 * 24 * HOUR;
    expect(timeAgo(now - 10_000, now)).toBe('1m ago');
    expect(timeAgo(now - 3 * HOUR, now)).toBe('3h ago');
    expect(timeAgo(now - 49 * HOUR, now)).toBe('2d ago');
    expect(timeAgo(now - 65 * 24 * HOUR, now)).toBe('2mo ago');
  });

  it('never divides a KDA by zero deaths', () => {
    expect(kdaRatio(7, 0, 5)).toBe(12);
    expect(kdaRatio(4, 2, 6)).toBe(5);
  });

  it('gives a win rate of zero with no games', () => {
    expect(winRate(0, 0)).toBe(0);
    expect(percent(winRate(3, 1))).toBe('75%');
  });

  it('drops the division for the tiers that have none', () => {
    expect(rankLabel('GOLD', 'II')).toBe('Gold II');
    expect(rankLabel('CHALLENGER', 'I')).toBe('Challenger');
  });

  it('names known queues and falls back for the rest', () => {
    expect(queueName(420)).toBe('Ranked Solo');
    expect(queueName(99999)).toBe('Game');
  });

  it('counts down to a start time', () => {
    const now = 1_000_000_000;
    expect(countdown(now + 50 * HOUR, now)).toBe('in 2d 2h');
    expect(countdown(now + 3 * HOUR, now)).toBe('in 3h');
    expect(countdown(now - 1, now)).toBe('Started');
  });
});
