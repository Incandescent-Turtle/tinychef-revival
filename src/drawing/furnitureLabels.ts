import { Text } from "pixi.js";
import { formatTime } from "../kernel/formatTime";
import type { Kitchen } from "../modules/Kitchen";
import type { Furniture } from "../modules/Restaurant";
import { TILE_WIDTH, tileToScreen } from "./tilePosition";

/** How far above the middle of its tile the text sits, to clear the top of the furniture. */
const HEIGHT_ABOVE_TILE = 66;

/** Makes the text above a stove. It's empty until `updateStoveLabel` fills it in. */
export function createStoveLabel(stove: Furniture, maxScale: number): Text {
  const label = createLabel(stove, maxScale);
  // Long names go onto a second line instead of covering the next stove.
  label.style.wordWrap = true;
  label.style.wordWrapWidth = TILE_WIDTH;
  // Clicking the text counts as clicking the stove.
  label.label = stove.id;
  label.eventMode = "static";
  return label;
}

/** Shows the dish on the stove, and how long it has left. */
export function updateStoveLabel(label: Text, stoveId: string, kitchen: Kitchen): void {
  const dish = kitchen.dishesByStoveId[stoveId];
  if (!dish) {
    label.text = "";
    return;
  }

  const { name } = kitchen.getRecipe(dish.recipeId);
  const secondsLeft = Math.max(0, Math.ceil((dish.finishAt - Date.now()) / 1000));
  label.text = `${name}\n${dish.isReady ? "Ready!" : formatTime(secondsLeft)}`;
}

/** Makes the text above a serving table. It's empty until `updateServingTableLabel` fills it in. */
export function createServingTableLabel(servingTable: Furniture, maxScale: number): Text {
  const label = createLabel(servingTable, maxScale);
  // Lets clicks through to a stove behind the text.
  label.eventMode = "none";
  return label;
}

/** Shows the food on the serving table, and how many servings are left. */
export function updateServingTableLabel(label: Text, servingTableId: string, kitchen: Kitchen): void {
  const food = kitchen.foodByServingTableId[servingTableId];
  if (!food) {
    label.text = "";
    return;
  }

  // On one line, because serving tables next to each other leave no room for two.
  label.text = `${kitchen.getRecipe(food.recipeId).name} ×${food.servings}`;
}

function createLabel(item: Furniture, maxScale: number): Text {
  const label = new Text({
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
  label.anchor.set(0.5, 1);
  label.position.set(position.x, position.y - HEIGHT_ABOVE_TILE);
  return label;
}
