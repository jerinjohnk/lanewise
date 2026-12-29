import { computeInsights } from './compute';
import { match } from '../../../test/fixtures';

describe('computeInsights', () => {
  it('summarises games, wins and KDA, newest first in the form strip', () => {
    const insights = computeInsights([
      match(3, { win: true, kills: 10, deaths: 0, assists: 5 }),
      match(2, { win: false, kills: 2, deaths: 5, assists: 3 }),
      match(1, { win: true, kills: 4, deaths: 5, assists: 6 }),
    ]);
    expect(insights.games).toBe(3);
    expect(insights.wins).toBe(2);
    expect(insights.form).toEqual([true, false, true]);
    expect(insights.kda).toBeCloseTo(30 / 10);
  });

  it('leaves remakes out of every number', () => {
    const insights = computeInsights([match(1), match(2, { remake: true, csPerMin: 0 })]);
    expect(insights.games).toBe(1);
    expect(insights.metrics.find((m) => m.key === 'cs')?.series).toEqual([7]);
  });

  it('leaves other game modes out', () => {
    const insights = computeInsights([match(1), match(2, { queueId: 450 })]);
    expect(insights.games).toBe(1);
  });

  it('orders each series oldest first whatever order the matches arrive in', () => {
    const insights = computeInsights([
      match(3, { csPerMin: 9 }),
      match(1, { csPerMin: 5 }),
      match(2, { csPerMin: 7 }),
    ]);
    expect(insights.metrics.find((m) => m.key === 'cs')?.series).toEqual([5, 7, 9]);
  });

  it('gives no trend with fewer than six games', () => {
    const insights = computeInsights([1, 2, 3, 4, 5].map((n) => match(n)));
    expect(insights.metrics.every((m) => m.change === null)).toBe(true);
    expect(insights.strongest).toBeNull();
    expect(insights.weakest).toBeNull();
  });

  it('compares the recent half with the older half', () => {
    const games = [1, 2, 3, 4, 5, 6].map((n) => match(n, { csPerMin: n <= 3 ? 5 : 6 }));
    const cs = computeInsights(games).metrics.find((m) => m.key === 'cs');
    expect(cs?.change).toBeCloseTo(0.2);
  });

  it('counts fewer deaths as the improvement and more as the slip', () => {
    const better = [1, 2, 3, 4, 5, 6].map((n) => match(n, { deaths: n <= 3 ? 8 : 4 }));
    expect(computeInsights(better).strongest).toBe('deaths');
    expect(computeInsights(better).weakest).toBeNull();

    const worse = [1, 2, 3, 4, 5, 6].map((n) => match(n, { deaths: n <= 3 ? 4 : 8 }));
    expect(computeInsights(worse).weakest).toBe('deaths');
    expect(computeInsights(worse).strongest).toBeNull();
  });

  it('handles no games at all', () => {
    const insights = computeInsights([]);
    expect(insights).toMatchObject({ games: 0, wins: 0, kda: 0, form: [], strongest: null });
  });
});
