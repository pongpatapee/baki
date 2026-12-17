/**
 * Position bookkeeping for drag-to-reorder lists. Pure functions marked as worklets so the drag
 * gesture can run them on the UI thread.
 */

/** Index of each item, keyed by id. */
export type Positions = Record<string, number>;

export function positionsOf(ids: readonly string[]): Positions {
  'worklet';
  const out: Positions = {};
  ids.forEach((id, i) => (out[id] = i));
  return out;
}

/** Moves `id` to index `to`; the items in between shift one place towards its old index. */
export function movePosition(positions: Positions, id: string, to: number): Positions {
  'worklet';
  const from = positions[id];
  if (from === undefined || from === to) return positions;
  const next: Positions = {};
  for (const key of Object.keys(positions)) {
    const p = positions[key]!;
    if (key === id) next[key] = to;
    else if (from < to && p > from && p <= to) next[key] = p - 1;
    else if (from > to && p < from && p >= to) next[key] = p + 1;
    else next[key] = p;
  }
  return next;
}

/** The ids in position order. */
export function orderOf(positions: Positions): string[] {
  'worklet';
  return Object.keys(positions).sort((a, b) => positions[a]! - positions[b]!);
}
