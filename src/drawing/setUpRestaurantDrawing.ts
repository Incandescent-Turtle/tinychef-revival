import { Viewport } from "pixi-viewport";
import { Application, Container } from "pixi.js";
import type { Clock } from "../kernel/Clock";
import type { Events } from "../kernel/events";
import type { CustomerManager } from "../modules/CustomerManager";
import type { Kitchen } from "../modules/Kitchen";
import type { PlateManager } from "../modules/PlateManager";
import type { Restaurant } from "../modules/Restaurant";
import type { WaiterManager } from "../modules/WaiterManager";
import { createFloorDrawing } from "./createFloorDrawing";
import { createFurnitureDrawing } from "./createFurnitureDrawing";
import {
  createServingTableLabel,
  createStoveLabel,
  updateServingTableLabel,
  updateStoveLabel,
} from "./furnitureLabels";
import { loadImages } from "./loadImages";
import { createPlateDrawing, updatePlateDrawing } from "./plateDrawing";
import { setUpPeopleDrawing } from "./setUpPeopleDrawing";
import { tileToScreen } from "./tilePosition";

const BASE_ART_URL = "packs/base/assets/manifest.json";
/** Art that replaces ours while developing, if there is any. Set in `.env.development.local`, which hosted builds ignore. */
const REPLACEMENT_ART_URL: string | undefined = import.meta.env.VITE_REPLACEMENT_ART;
const BACKGROUND_COLOR = "#f6e7cf";
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;

/** Starts PixiJS inside the given element and draws the restaurant. */
export async function setUpRestaurantDrawing(
  element: HTMLElement,
  restaurant: Restaurant,
  kitchen: Kitchen,
  plates: PlateManager,
  customers: CustomerManager,
  waiters: WaiterManager,
  clock: Clock,
  events: Events,
): Promise<void> {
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

  // The most that images and text get enlarged on this screen.
  const maxScale = MAX_ZOOM * window.devicePixelRatio;
  const artUrls = REPLACEMENT_ART_URL ? [BASE_ART_URL, REPLACEMENT_ART_URL] : [BASE_ART_URL];
  await loadImages(artUrls, maxScale);

  // A Viewport is a container the player can pan and zoom.
  const viewport = new Viewport({ events: pixiApp.renderer.events });
  viewport.addChild(createFloorDrawing(restaurant.columns, restaurant.rows));
  // Furniture and people share a layer that sorts them by zIndex, so people can walk in front of furniture and behind it.
  const furnitureAndPeople = new Container({ sortableChildren: true });
  for (const item of restaurant.furniture) {
    const furnitureDrawing = createFurnitureDrawing(item);
    furnitureAndPeople.addChild(furnitureDrawing);
    if (item.kind === "table") {
      const plateDrawing = createPlateDrawing();
      furnitureDrawing.addChild(plateDrawing);
      pixiApp.ticker.add(() => updatePlateDrawing(plateDrawing, plates.platesByTableId[item.id]));
    }
  }
  viewport.addChild(furnitureAndPeople);
  pixiApp.stage.addChild(viewport);

  for (const stove of restaurant.getFurnitureOfKind("stove")) {
    const label = createStoveLabel(stove, maxScale);
    viewport.addChild(label);
    pixiApp.ticker.add(() => updateStoveLabel(label, stove.id, kitchen));
  }
  for (const servingTable of restaurant.getFurnitureOfKind("servingTable")) {
    const label = createServingTableLabel(servingTable, maxScale);
    viewport.addChild(label);
    pixiApp.ticker.add(() => updateServingTableLabel(label, servingTable.id, kitchen));
  }
  setUpPeopleDrawing(furnitureAndPeople, customers, waiters, clock, events, pixiApp);
  setUpFurnitureClicks(viewport, restaurant, events);

  setUpPanAndZoom(viewport);
  centerRoom(viewport, restaurant);
  pixiApp.renderer.on("resize", (screenWidth, screenHeight) => {
    // Keeps the player looking at the same place.
    const { x, y } = viewport.center;
    viewport.resize(screenWidth, screenHeight);
    viewport.moveCenter(x, y);
  });
}

function setUpFurnitureClicks(viewport: Viewport, restaurant: Restaurant, events: Events): void {
  // "clicked" doesn't fire when the player was dragging the room around.
  viewport.on("clicked", ({ event }) => {
    const item = restaurant.furniture.find(({ id }) => id === event.target.label);
    if (item) {
      events.emit("furnitureClicked", { furnitureId: item.id, kind: item.kind });
    }
  });
}

function setUpPanAndZoom(viewport: Viewport): void {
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

function centerRoom(viewport: Viewport, restaurant: Restaurant): void {
  const middleColumn = (restaurant.columns + 1) / 2;
  const middleRow = (restaurant.rows + 1) / 2;
  viewport.moveCenter(tileToScreen(middleColumn, middleRow));
}
