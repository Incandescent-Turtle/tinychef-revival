import { Application, Container } from "pixi.js";
import { drawFloor } from "./drawFloor";
import { drawFurniture } from "./drawFurniture";
import { ROOM_COLUMNS, ROOM_FURNITURE, ROOM_ROWS } from "./placeholderRoom";

const BACKGROUND_COLOR = "#f6e7cf";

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

  const room = new Container();
  room.addChild(drawFloor(ROOM_COLUMNS, ROOM_ROWS));
  room.addChild(drawFurniture(ROOM_FURNITURE));
  pixiApp.stage.addChild(room);
  moveToCenter(room, pixiApp.screen.width, pixiApp.screen.height);
}

function moveToCenter(object: Container, screenWidth: number, screenHeight: number): void {
  const bounds = object.getLocalBounds();
  object.x = screenWidth / 2 - (bounds.x + bounds.width / 2);
  object.y = screenHeight / 2 - (bounds.y + bounds.height / 2);
}
