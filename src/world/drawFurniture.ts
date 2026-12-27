import { Container, Graphics } from "pixi.js";
import type { Furniture, FurnitureKind } from "./placeholderRoom";
import { TILE_HEIGHT, TILE_WIDTH, tileToScreen } from "./tilePosition";

/** What each kind of furniture looks like until it has a picture. Heights are in pixels. */
const BLOCK_LOOKS: Record<FurnitureKind, { color: string; height: number }> = {
  stove: { color: "#c8553d", height: 40 },
  servingTable: { color: "#588b8b", height: 30 },
  table: { color: "#f2d0a4", height: 28 },
  chair: { color: "#8d6b94", height: 18 },
  plant: { color: "#6a994e", height: 50 },
};

/** How much of its tile a block covers. The gap keeps neighbours apart. */
const BLOCK_SCALE = 0.8;

const SHADOW_COLOR = "#000000";

export function drawFurniture(furniture: Furniture[]): Container {
  // Pixi draws children with a higher zIndex on top of the others.
  const layer = new Container({ sortableChildren: true });
  for (const item of furniture) {
    const { color, height } = BLOCK_LOOKS[item.kind];
    const block = drawBlock(color, height);
    const position = tileToScreen(item.column, item.row);
    block.position.set(position.x, position.y);
    // Furniture lower on the screen is closer to us, so it covers what's behind it.
    block.zIndex = position.y;
    layer.addChild(block);
  }
  return layer;
}

/** Draws a box. We see three of its faces: the top, and the two that face us. */
function drawBlock(color: string, height: number): Graphics {
  const halfWidth = (TILE_WIDTH / 2) * BLOCK_SCALE;
  const halfDepth = (TILE_HEIGHT / 2) * BLOCK_SCALE;

  // The corners of the box where it stands on the floor. (0, 0) is the middle of the tile.
  const back = { x: 0, y: -halfDepth };
  const right = { x: halfWidth, y: 0 };
  const front = { x: 0, y: halfDepth };
  const left = { x: -halfWidth, y: 0 };

  // The same corners at the top of the box.
  const topBack = { x: back.x, y: back.y - height };
  const topRight = { x: right.x, y: right.y - height };
  const topFront = { x: front.x, y: front.y - height };
  const topLeft = { x: left.x, y: left.y - height };

  const leftFace = [left, front, topFront, topLeft];
  const rightFace = [front, right, topRight, topFront];
  const topFace = [topBack, topRight, topFront, topLeft];

  const block = new Graphics();
  block.poly(topFace).fill(color);
  block.poly(leftFace).fill(color);
  block.poly(rightFace).fill(color);

  // Darkening the sides makes the box look solid.
  block.poly(leftFace).fill({ color: SHADOW_COLOR, alpha: 0.15 });
  block.poly(rightFace).fill({ color: SHADOW_COLOR, alpha: 0.3 });
  return block;
}
