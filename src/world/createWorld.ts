import { Viewport } from "pixi-viewport";
import { Application } from "pixi.js";
import type { Events } from "../kernel/events";
import type { CustomerManager } from "../modules/CustomerManager";
import type { Kitchen } from "../modules/Kitchen";
import type { Restaurant } from "../modules/Restaurant";
import { createCustomerDrawing, updateCustomerDrawing } from "./drawCustomer";
import { drawFloor } from "./drawFloor";
import { drawFurniture } from "./drawFurniture";
import {
  createServingTableLabel,
  createStoveLabel,
  updateServingTableLabel,
  updateStoveLabel,
} from "./furnitureLabels";
import { loadImages } from "./loadImages";
import { tileToScreen } from "./tilePosition";

const IMAGE_MANIFEST_URL = "packs/base/assets/manifest.json";
const BACKGROUND_COLOR = "#f6e7cf";
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;

/** Starts PixiJS inside the given element and draws the restaurant. */
export async function createWorld(
  element: HTMLElement,
  restaurant: Restaurant,
  kitchen: Kitchen,
  customers: CustomerManager,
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
  await loadImages(IMAGE_MANIFEST_URL, maxScale);

  // A Viewport is a container the player can pan and zoom.
  const viewport = new Viewport({ events: pixiApp.renderer.events });
  viewport.addChild(drawFloor(restaurant.columns, restaurant.rows));
  // People go in the same layer, so they can walk in front of furniture and behind it.
  const furnitureAndPeople = drawFurniture(restaurant.furniture);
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
  events.on("customerArrived", ({ customerId }) => {
    const customer = customers.list.find(({ id }) => id === customerId);
    if (!customer) return;
    const drawing = createCustomerDrawing();
    furnitureAndPeople.addChild(drawing.container);
    pixiApp.ticker.add(() => updateCustomerDrawing(drawing, customer));
  });
  announceStoveClicks(viewport, restaurant, events);

  addPanAndZoom(viewport);
  centerRoom(viewport, restaurant);
  pixiApp.renderer.on("resize", (screenWidth, screenHeight) => {
    // Keeps the player looking at the same place.
    const { x, y } = viewport.center;
    viewport.resize(screenWidth, screenHeight);
    viewport.moveCenter(x, y);
  });
}

function announceStoveClicks(viewport: Viewport, restaurant: Restaurant, events: Events): void {
  // "clicked" doesn't fire when the player was dragging the room around.
  viewport.on("clicked", ({ event }) => {
    const item = restaurant.furniture.find(({ id }) => id === event.target.label);
    if (item?.kind === "stove") events.emit("stoveClicked", { stoveId: item.id });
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

function centerRoom(viewport: Viewport, restaurant: Restaurant): void {
  const middleColumn = (restaurant.columns + 1) / 2;
  const middleRow = (restaurant.rows + 1) / 2;
  viewport.moveCenter(tileToScreen(middleColumn, middleRow));
}
