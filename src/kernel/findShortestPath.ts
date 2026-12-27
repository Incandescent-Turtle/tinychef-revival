export interface Tile {
  column: number;
  row: number;
}

interface Step {
  tile: Tile;
  /** The starting tile has none. */
  previousStep?: Step;
}

/**
 * Returns each tile to step on, without the starting one, or undefined if there's no way there.
 * Never moves diagonally. The last tile doesn't have to be walkable.
 */
export function findShortestPath(
  from: Tile,
  to: Tile,
  isWalkable: (tile: Tile) => boolean,
): Tile[] | undefined {
  // A breadth-first search: it visits every tile one step away, then two steps away, and so on,
  // so the first way it finds is a shortest one.
  const steps: Step[] = [{ tile: from }];
  const foundTiles = new Set([getTileKey(from)]);

  // Steps added to the list during the loop get visited too.
  for (const step of steps) {
    if (isSameTile(step.tile, to)) return tracePath(step);

    for (const neighbour of getNeighbours(step.tile)) {
      const canEnter = isWalkable(neighbour) || isSameTile(neighbour, to);
      const key = getTileKey(neighbour);
      if (canEnter && !foundTiles.has(key)) {
        foundTiles.add(key);
        steps.push({ tile: neighbour, previousStep: step });
      }
    }
  }
  return undefined;
}

/** Works backwards from the last step to the start. */
function tracePath(lastStep: Step): Tile[] {
  const path: Tile[] = [];
  let step = lastStep;
  while (step.previousStep) {
    path.push(step.tile);
    step = step.previousStep;
  }
  return path.reverse();
}

function getNeighbours({ column, row }: Tile): Tile[] {
  return [
    { column: column + 1, row },
    { column: column - 1, row },
    { column, row: row + 1 },
    { column, row: row - 1 },
  ];
}

function isSameTile(a: Tile, b: Tile): boolean {
  return a.column === b.column && a.row === b.row;
}

function getTileKey({ column, row }: Tile): string {
  return `${column},${row}`;
}
