import { Assets, Graphics, Sprite, type Container, type Texture } from "pixi.js";
import type { Angle, Furniture, FurnitureKind } from "../modules/Restaurant";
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

/** Makes the drawing for one piece of furniture. */
export function createFurnitureDrawing(item: Furniture): Container {
  const drawing = createImageOrBlock(item.kind, item.angle);
  const position = tileToScreen(item.column, item.row);
  drawing.position.set(position.x, position.y);
  // Furniture lower on the screen is closer to us, so it covers what's behind it.
  drawing.zIndex = position.y;
  // So we can tell which item was clicked.
  drawing.label = item.id;
  drawing.eventMode = "static";
  return drawing;
}

/** Uses a coloured block for furniture that doesn't have an image. */
function createImageOrBlock(kind: FurnitureKind, angle: Angle): Container {
  const imageId = `furn.${kind}.main`;
  if (Assets.cache.has(imageId)) {
    return createImageDrawing(Assets.get(imageId), angle);
  }

  const { color, height } = BLOCK_LOOKS[kind];
  return createBlockDrawing(color, height);
}

/**
 * Images are one tile wide, and their bottom edge touches the front corner of the tile.
 * They show furniture facing the next row (90 degrees).
 */
function createImageDrawing(image: Texture, angle: Angle): Sprite {
  const sprite = new Sprite(image);
  // The anchor is the point of the image that goes on the middle of the tile, from 0 to 1.
  const distanceFromBottom = TILE_HEIGHT / 2;
  sprite.anchor.set(0.5, 1 - distanceFromBottom / image.height);
  if (isMirroredAt(angle)) {
    sprite.scale.x = -1;
  }
  return sprite;
}

/** Rows and columns run down the screen to opposite sides, so mirroring an image that faces the next row makes it face the next column. */
function isMirroredAt(angle: Angle): boolean {
  return angle === 0 || angle === 270;
}

/** Draws a box. We see three of its faces: the top, and the two that face us. */
function createBlockDrawing(color: string, height: number): Graphics {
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
