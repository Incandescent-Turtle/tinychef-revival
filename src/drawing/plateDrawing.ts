import { Assets, Sprite } from "pixi.js";
import type { Plate, PlateState } from "../modules/PlateManager";
import { showImageOnTile } from "./showImageOnTile";

const IMAGE_IDS: Record<PlateState, string> = {
  full: "dish.default.full",
  halfEaten: "dish.default.half",
  dirty: "plate.dirty",
  // As in the original, it looks the same until it's gone.
  beingCleaned: "plate.dirty",
};

/** Makes the drawing for the plate on a table. It's hidden until `updatePlateDrawing` shows a plate. */
export function createPlateDrawing(): Sprite {
  return new Sprite({ visible: false });
}

/** Shows how much food is left on the plate, or nothing if there's no plate. */
export function updatePlateDrawing(drawing: Sprite, plate: Readonly<Plate> | undefined): void {
  drawing.visible = plate !== undefined;
  if (plate) {
    showImageOnTile(drawing, Assets.get(IMAGE_IDS[plate.state]));
  }
}
