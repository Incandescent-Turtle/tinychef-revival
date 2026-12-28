import { Graphics } from "pixi.js";
import { TILE_HEIGHT, TILE_WIDTH, tileToScreen } from "./tilePosition";

const LIGHT_TILE_COLOR = "#e8c39e";
const DARK_TILE_COLOR = "#d9ab82";

/** Makes a checkered floor. Tiles are numbered from 1, because 0 is where the walls go. */
export function createFloorDrawing(columns: number, rows: number): Graphics {
  const floor = new Graphics();
  for (let column = 1; column <= columns; column++) {
    for (let row = 1; row <= rows; row++) {
      const isLightTile = (column + row) % 2 === 0;
      drawTile(floor, column, row, isLightTile ? LIGHT_TILE_COLOR : DARK_TILE_COLOR);
    }
  }
  return floor;
}

function drawTile(floor: Graphics, column: number, row: number, color: string): void {
  const center = tileToScreen(column, row);
  const top = { x: center.x, y: center.y - TILE_HEIGHT / 2 };
  const right = { x: center.x + TILE_WIDTH / 2, y: center.y };
  const bottom = { x: center.x, y: center.y + TILE_HEIGHT / 2 };
  const left = { x: center.x - TILE_WIDTH / 2, y: center.y };
  floor.poly([top, right, bottom, left]).fill(color);
}
