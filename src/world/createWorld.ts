import { Viewport } from "pixi-viewport";
import { Application } from "pixi.js";
import { drawFloor } from "./drawFloor";
import { drawFurniture } from "./drawFurniture";
import { ROOM_COLUMNS, ROOM_FURNITURE, ROOM_ROWS } from "./placeholderRoom";
import { tileToScreen } from "./tilePosition";

const BACKGROUND_COLOR = "#f6e7cf";

/** How far past the edge of the room the player can look, in pixels. */
const ROOM_MARGIN = 100;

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

  // A Viewport is a container the player can pan and zoom.
  const room = new Viewport({ events: pixiApp.renderer.events });
  room.addChild(drawFloor(ROOM_COLUMNS, ROOM_ROWS));
  room.addChild(drawFurniture(ROOM_FURNITURE));
  pixiApp.stage.addChild(room);

  addPanAndZoom(room);
  centerRoom(room);
  pixiApp.renderer.on("resize", (screenWidth, screenHeight) => {
    room.resize(screenWidth, screenHeight);
    centerRoom(room);
  });
}

function addPanAndZoom(room: Viewport): void {
  room.drag().pinch().wheel().clampZoom({ minScale: 0.5, maxScale: 2 });

  // Stops the player from dragging the room off the screen.
  const roomEdges = room.getLocalBounds();
  room.clamp({
    left: roomEdges.left - ROOM_MARGIN,
    right: roomEdges.right + ROOM_MARGIN,
    top: roomEdges.top - ROOM_MARGIN,
    bottom: roomEdges.bottom + ROOM_MARGIN,
  });
}

function centerRoom(room: Viewport): void {
  const middleColumn = (ROOM_COLUMNS + 1) / 2;
  const middleRow = (ROOM_ROWS + 1) / 2;
  room.moveCenter(tileToScreen(middleColumn, middleRow));
}
