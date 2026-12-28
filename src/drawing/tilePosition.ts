// The room is a square grid, drawn isometrically: we look down at it from one corner, so each square tile appears as a diamond, twice as wide as it is tall.
export const TILE_WIDTH = 80;
export const TILE_HEIGHT = 40;

/** Converts a tile's column and row in the grid to the pixel position of its centre. */
export function tileToScreen(column: number, row: number): { x: number; y: number } {
  // On screen, the next column is down and to the right, and the next row is down and to the left. Each is half a tile away.
  return {
    x: (column - row) * (TILE_WIDTH / 2),
    y: (column + row) * (TILE_HEIGHT / 2),
  };
}
