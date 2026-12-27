import { Application, type Container } from "pixi.js";
import { drawFloor } from "./drawFloor";

const BACKGROUND_COLOR = "#f6e7cf";

// The size of the room in a new game.
const ROOM_COLUMNS = 6;
const ROOM_ROWS = 8;

/** Starts PixiJS inside the given element and draws the restaurant. */
export async function createWorld(element: HTMLElement): Promise<void> {
  const pixiApp = new Application();
  await pixiApp.init({
    background: BACKGROUND_COLOR,
    resizeTo: element,
    antialias: true,
    // Keeps the picture sharp on high-density screens.
    autoDensity: true,
    resolution: window.devicePixelRatio,
  });
  element.append(pixiApp.canvas);

  const floor = drawFloor(ROOM_COLUMNS, ROOM_ROWS);
  pixiApp.stage.addChild(floor);
  moveToCenter(floor, pixiApp.screen.width, pixiApp.screen.height);
}

function moveToCenter(object: Container, screenWidth: number, screenHeight: number): void {
  const bounds = object.getLocalBounds();
  object.x = screenWidth / 2 - (bounds.x + bounds.width / 2);
  object.y = screenHeight / 2 - (bounds.y + bounds.height / 2);
}
