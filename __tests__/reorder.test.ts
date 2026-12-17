import { movePosition, orderOf, positionsOf } from '@/domain/reorder';

const order = (ids: string[], id: string, to: number) => orderOf(movePosition(positionsOf(ids), id, to));

describe('drag reorder positions', () => {
  it('moves an item down, shifting the ones in between up', () => {
    expect(order(['a', 'b', 'c', 'd'], 'a', 2)).toEqual(['b', 'c', 'a', 'd']);
  });

  it('moves an item up, shifting the ones in between down', () => {
    expect(order(['a', 'b', 'c', 'd'], 'd', 0)).toEqual(['d', 'a', 'b', 'c']);
  });

  it('keeps positions a permutation through a sequence of moves', () => {
    let p = positionsOf(['a', 'b', 'c', 'd', 'e']);
    for (const [id, to] of [['c', 4], ['c', 0], ['e', 1], ['a', 3]] as const) p = movePosition(p, id, to);
    expect(Object.values(p).sort()).toEqual([0, 1, 2, 3, 4]);
    expect(orderOf(p)).toEqual(['c', 'e', 'b', 'a', 'd']);
  });

  it('ignores unknown ids and no-op moves', () => {
    const p = positionsOf(['a', 'b']);
    expect(movePosition(p, 'x', 0)).toBe(p);
    expect(movePosition(p, 'a', 0)).toBe(p);
  });
});
