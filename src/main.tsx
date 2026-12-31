import { render } from "preact";
import { setUpRestaurantDrawing } from "./drawing/setUpRestaurantDrawing";
import { Clock, SECONDS_PER_STEP, type TimeData } from "./kernel/Clock";
import { Events } from "./kernel/events";
import { loadJson } from "./kernel/loadJson";
import { CustomerManager, type CustomerData } from "./modules/CustomerManager";
import { Economy } from "./modules/Economy";
import { Kitchen, type Recipe } from "./modules/Kitchen";
import type { PersonData } from "./modules/Person";
import { PlateManager, type PlateData } from "./modules/PlateManager";
import { Popularity, type PopularityData } from "./modules/Popularity";
import { Restaurant } from "./modules/Restaurant";
import { setUpCleaningByHand } from "./modules/setUpCleaningByHand";
import { TableClaims } from "./modules/TableClaims";
import { WaiterManager, type WaiterData } from "./modules/WaiterManager";
import { type GameDocument, loadNewGame } from "./saves/gameDocument";
import { GameSaver } from "./saves/GameSaver";
import { loadLastPlayedSave, storeNewGame } from "./saves/saveStorage";
import { addTestStarts, getTestStartNames } from "./saves/testStarts";
import { App } from "./ui/App";
import "./style.css";

const RECIPES_URL = "packs/base/recipes.json";
const PEOPLE_URL = "packs/base/people.json";
const CUSTOMERS_URL = "packs/base/customers.json";
const WAITERS_URL = "packs/base/waiters.json";
const PLATES_URL = "packs/base/plates.json";
const POPULARITY_URL = "packs/base/popularity.json";
const TIME_URL = "packs/base/time.json";

const testStartNames = getTestStartNames();
const isTestStart = testStartNames.length > 0;
const gameDocument = await loadGameDocument();
const recipes = await loadJson<Recipe[]>(RECIPES_URL);
const personData = await loadJson<PersonData>(PEOPLE_URL);
const customerData = await loadJson<CustomerData>(CUSTOMERS_URL);
const waiterData = await loadJson<WaiterData>(WAITERS_URL);
const plateData = await loadJson<PlateData>(PLATES_URL);
const popularityData = await loadJson<PopularityData>(POPULARITY_URL);
const timeData = await loadJson<TimeData>(TIME_URL);
const events = new Events();
const restaurant = new Restaurant(gameDocument.restaurant);
const servingTableIds = restaurant.getFurnitureOfKind("servingTable").map(({ id }) => id);
const economy = new Economy(gameDocument.economy.coins, events);
const kitchen = new Kitchen(gameDocument.kitchen, recipes, servingTableIds, economy, events);
const plates = new PlateManager(plateData, events);
const tableClaims = new TableClaims();
const popularity = new Popularity(gameDocument.popularity.percent, popularityData, events);
const customers = new CustomerManager(
  { restaurant, kitchen, plates, economy, popularity, tableClaims },
  customerData,
  personData,
  events,
);
const waiters = new WaiterManager(
  { restaurant, kitchen, plates, customers, tableClaims },
  gameDocument.waiters.count,
  waiterData,
  personData,
  events,
);
// A test start never saves, so it can't overwrite a real game.
const gameSaver = isTestStart
  ? undefined
  : new GameSaver({ restaurant, kitchen, economy, popularity, waiters }, gameDocument, events);
const clock = new Clock({ runStep, onReturnFromAway: () => location.reload() }, timeData);

setUpCleaningByHand(plates, waiters, events);
await setUpRestaurantDrawing(
  getElement("restaurant"),
  restaurant,
  kitchen,
  plates,
  customers,
  waiters,
  clock,
  events,
);
render(
  <App recipes={recipes} kitchen={kitchen} economy={economy} popularity={popularity} events={events} />,
  getElement("ui"),
);

clock.setStartTime(Date.now());
document.addEventListener("visibilitychange", updatePlayerPresence);
window.addEventListener("pagehide", () => gameSaver?.save());
// The game can open in a tab that's already hidden.
updatePlayerPresence();
setInterval(() => clock.update(Date.now()), SECONDS_PER_STEP * 1000);

async function loadGameDocument(): Promise<GameDocument> {
  if (isTestStart) {
    return addTestStarts(await loadNewGame(), testStartNames);
  }
  const save = await loadLastPlayedSave();
  if (save) {
    return save;
  }
  const newGame = await loadNewGame();
  storeNewGame(newGame);
  return newGame;
}

function updatePlayerPresence(): void {
  if (document.hidden) {
    clock.playerLeft(Date.now());
    gameSaver?.save();
  } else {
    clock.playerReturned(Date.now());
  }
}

function runStep(): void {
  kitchen.markFinishedDishesReady(Date.now());
  customers.update(SECONDS_PER_STEP);
  waiters.update(SECONDS_PER_STEP);
  plates.update(SECONDS_PER_STEP);
  gameSaver?.update(SECONDS_PER_STEP);
}

function getElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`index.html has no element with the id "${id}"`);
  }
  return element;
}
