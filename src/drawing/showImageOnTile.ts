import type { Sprite, Texture } from "pixi.js";
import { TILE_HEIGHT } from "./tilePosition";

/**
 * Shows an image of something that stands on a tile. (0, 0) is the middle of the tile.
 * Images are one tile wide, and their bottom edge touches the front corner of the tile.
 */
export function showImageOnTile(sprite: Sprite, image: Texture): void {
  sprite.texture = image;
  // The anchor is the point of the image that goes on the middle of the tile, from 0 to 1.
  const distanceFromBottom = TILE_HEIGHT / 2;
  sprite.anchor.set(0.5, 1 - distanceFromBottom / image.height);
}
