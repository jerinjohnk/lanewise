import { columnsFor } from './use-layout';

describe('columnsFor', () => {
  it('keeps three columns on phones, however narrow', () => {
    expect(columnsFor(320)).toBe(3);
    expect(columnsFor(440)).toBe(3);
  });

  it('adds columns as the window widens, instead of growing the cards', () => {
    expect(columnsFor(744)).toBe(5);
    expect(columnsFor(1032)).toBe(7);
    expect(columnsFor(1376)).toBe(9);
  });
});
