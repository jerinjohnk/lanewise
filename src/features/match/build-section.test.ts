import { maxOrder, visits } from './build-section';

describe('maxOrder', () => {
  it('ranks the basic abilities by which was maxed first', () => {
    // W reaches three points at level 5, Q at level 10, E never.
    expect(maxOrder([2, 1, 3, 2, 2, 4, 2, 1, 2, 1])).toEqual([2, 1, 3]);
  });

  it('leaves out an ability that was never taken, and the ultimate', () => {
    expect(maxOrder([1, 1, 4, 1])).toEqual([1]);
    expect(maxOrder([])).toEqual([]);
  });
});

describe('visits', () => {
  it('groups purchases made on one trip to the shop', () => {
    const purchases = [
      { at: 8, itemId: 1055 },
      { at: 12, itemId: 2003 },
      { at: 300, itemId: 1038 },
      { at: 330, itemId: 1036 },
      { at: 600, itemId: 3031 },
    ];
    expect(visits(purchases)).toEqual([
      { at: 8, items: [1055, 2003] },
      { at: 300, items: [1038, 1036] },
      { at: 600, items: [3031] },
    ]);
  });
});
