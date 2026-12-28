export interface Tile {
  column: number;
  row: number;
}

/** Like a tile, but it can be partway between two. */
export interface Position {
  column: number;
  row: number;
}

/** The four tiles that share an edge with this one, even if they're outside the room. */
export function getNeighbours({ column, row }: Tile): Tile[] {
  return [
    { column: column + 1, row },
    { column: column - 1, row },
    { column, row: row + 1 },
    { column, row: row - 1 },
  ];
}

export function getDistance(from: Position, to: Position): number {
  return Math.hypot(to.column - from.column, to.row - from.row);
}

export function sortNearestFirst<Item extends Position>(items: readonly Item[], from: Position): Item[] {
  return items.toSorted((a, b) => getDistance(from, a) - getDistance(from, b));
}

/** `fraction` is how far along the way it is, from 0 to 1. */
export function getPositionBetween(from: Position, to: Position, fraction: number): Position {
  return {
    column: from.column + (to.column - from.column) * fraction,
    row: from.row + (to.row - from.row) * fraction,
  };
}
