import { Text } from "pixi.js";
import { formatTime } from "../kernel/formatTime";
import type { Kitchen } from "../modules/Kitchen";
import type { Furniture } from "./room";
import { TILE_WIDTH, tileToScreen } from "./tilePosition";

/** How far above the middle of its tile the text sits, to clear the top of the furniture. */
const HEIGHT_ABOVE_TILE = 66;

/** Makes the text above a stove. It's empty until `updateStoveStatus` fills it in. */
export function drawStoveStatus(stove: Furniture, maxScale: number): Text {
  const status = drawStatus(stove, maxScale);
  // Long names go onto a second line instead of covering the next stove.
  status.style.wordWrap = true;
  status.style.wordWrapWidth = TILE_WIDTH;
  return status;
}

/** Shows the dish on the stove, and how long it has left. */
export function updateStoveStatus(status: Text, stoveId: string, kitchen: Kitchen): void {
  const dish = kitchen.dishesByStove[stoveId];
  if (!dish) {
    status.text = "";
    return;
  }

  const { name } = kitchen.getRecipe(dish.recipeId);
  const secondsLeft = Math.max(0, Math.ceil((dish.finishAt - Date.now()) / 1000));
  status.text = `${name}\n${dish.isReady ? "Ready!" : formatTime(secondsLeft)}`;
}

/** Makes the text above a serving table. It's empty until `updateServingTableStatus` fills it in. */
export function drawServingTableStatus(servingTable: Furniture, maxScale: number): Text {
  return drawStatus(servingTable, maxScale);
}

/** Shows the food on the serving table, and how many servings are left. */
export function updateServingTableStatus(status: Text, servingTableId: string, kitchen: Kitchen): void {
  const food = kitchen.foodByServingTable[servingTableId];
  if (!food) {
    status.text = "";
    return;
  }

  // On one line, because serving tables next to each other leave no room for two.
  status.text = `${kitchen.getRecipe(food.recipeId).name} ×${food.servings}`;
}

function drawStatus(item: Furniture, maxScale: number): Text {
  const status = new Text({
    style: {
      fontFamily: "system-ui",
      fontSize: 13,
      fontWeight: "bold",
      align: "center",
      fill: "#3b2f2f",
      // A light outline, so it's readable on top of anything.
      stroke: { color: "#fffaf0", width: 4, join: "round" },
    },
    // Like SVGs, text is turned into pixels, so make enough to stay sharp when zoomed in.
    resolution: maxScale,
  });
  const position = tileToScreen(item.column, item.row);
  status.anchor.set(0.5, 1);
  status.position.set(position.x, position.y - HEIGHT_ABOVE_TILE);
  return status;
}
