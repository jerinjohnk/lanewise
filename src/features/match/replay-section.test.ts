import { eventsDuring, goldLead, onMap } from './replay-section';
import { builds } from '../../../test/fixtures';

const { replay } = builds;

describe('replay helpers', () => {
  it('puts the game’s corners on the picture’s corners, with north at the top', () => {
    expect(onMap(-120, -120)).toEqual({ left: 0, top: 1 });
    expect(onMap(14870, 14980)).toEqual({ left: 1, top: 0 });
  });

  it('lists what fell between one frame and the next', () => {
    expect(eventsDuring(replay, 0)).toEqual([]);
    expect(eventsDuring(replay, 1).map((event) => event.kind)).toEqual(['kill', 'dragon']);
    // The last frame has no end, so anything after it still counts.
    expect(eventsDuring(replay, 2)).toEqual([]);
  });

  it('skips kinds of event it has no picture for', () => {
    const odd = { ...replay, events: [{ ...replay.events[0]!, kind: 'something-new' }] };
    expect(eventsDuring(odd, 1)).toEqual([]);
  });

  it('adds up blue’s gold against red’s', () => {
    expect(goldLead(replay, 0)).toBe(0);
    expect(goldLead(replay, 1)).toBe(500);
    expect(goldLead(replay, 99)).toBe(0);
  });
});
