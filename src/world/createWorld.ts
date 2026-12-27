import { Viewport } from "pixi-viewport";
import { Application } from "pixi.js";
import { drawFloor } from "./drawFloor";
import { drawFurniture } from "./drawFurniture";
import { loadImages } from "./loadImages";
import { loadRoom, type Room } from "./room";
import { tileToScreen } from "./tilePosition";

const STARTING_ROOM_URL = "packs/base/room.json";
const IMAGE_MANIFEST_URL = "packs/base/assets/manifest.json";
const BACKGROUND_COLOR = "#f6e7cf";
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;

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

  const room = await loadRoom(STARTING_ROOM_URL);
  await loadImages(IMAGE_MANIFEST_URL, MAX_ZOOM * window.devicePixelRatio);

  // A Viewport is a container the player can pan and zoom.
  const viewport = new Viewport({ events: pixiApp.renderer.events });
  viewport.addChild(drawFloor(room.columns, room.rows));
  viewport.addChild(drawFurniture(room.furniture));
  pixiApp.stage.addChild(viewport);

  addPanAndZoom(viewport);
  centerRoom(viewport, room);
  pixiApp.renderer.on("resize", (screenWidth, screenHeight) => {
    viewport.resize(screenWidth, screenHeight);
    centerRoom(viewport, room);
  });
}

function addPanAndZoom(viewport: Viewport): void {
  viewport.drag().pinch().wheel().clampZoom({ minScale: MIN_ZOOM, maxScale: MAX_ZOOM });

  // Keeps some of the room at the centre of the screen, so the player can't lose it.
  const roomEdges = viewport.getLocalBounds();
  viewport.on("moved", () => {
    const { x, y } = viewport.center;
    viewport.moveCenter(
      clamp(x, roomEdges.left, roomEdges.right),
      clamp(y, roomEdges.top, roomEdges.bottom),
    );
  });
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function centerRoom(viewport: Viewport, room: Room): void {
  const middleColumn = (room.columns + 1) / 2;
  const middleRow = (room.rows + 1) / 2;
  viewport.moveCenter(tileToScreen(middleColumn, middleRow));
}
