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
import { Restaurant, type Room } from "./modules/Restaurant";
import { setUpCleaningByHand } from "./modules/setUpCleaningByHand";
import { TableClaims } from "./modules/TableClaims";
import { WaiterManager, type WaiterData } from "./modules/WaiterManager";
import { App } from "./ui/App";
import "./style.css";

const STARTING_ROOM_URL = "packs/base/room.json";
const RECIPES_URL = "packs/base/recipes.json";
const NEW_GAME_URL = "packs/base/newGame.json";
const PEOPLE_URL = "packs/base/people.json";
const CUSTOMERS_URL = "packs/base/customers.json";
const WAITERS_URL = "packs/base/waiters.json";
const PLATES_URL = "packs/base/plates.json";
const POPULARITY_URL = "packs/base/popularity.json";
const TIME_URL = "packs/base/time.json";

const room = await loadJson<Room>(STARTING_ROOM_URL);
const recipes = await loadJson<Recipe[]>(RECIPES_URL);
const newGame = await loadJson<{ coins: number; popularity: number; waiterCount: number }>(NEW_GAME_URL);
const personData = await loadJson<PersonData>(PEOPLE_URL);
const customerData = await loadJson<CustomerData>(CUSTOMERS_URL);
const waiterData = await loadJson<WaiterData>(WAITERS_URL);
const plateData = await loadJson<PlateData>(PLATES_URL);
const popularityData = await loadJson<PopularityData>(POPULARITY_URL);
const timeData = await loadJson<TimeData>(TIME_URL);
const events = new Events();
const restaurant = new Restaurant(room);
const servingTableIds = restaurant.getFurnitureOfKind("servingTable").map(({ id }) => id);
const economy = new Economy(newGame.coins, events);
const kitchen = new Kitchen(recipes, servingTableIds, economy, events);
const plates = new PlateManager(plateData, events);
const tableClaims = new TableClaims();
const popularity = new Popularity(newGame.popularity, popularityData, events);
const customers = new CustomerManager(
  { restaurant, kitchen, plates, economy, popularity, tableClaims },
  customerData,
  personData,
  events,
);
const waiters = new WaiterManager(
  { restaurant, kitchen, plates, customers, tableClaims },
  newGame.waiterCount,
  waiterData,
  personData,
  events,
);
const clock = new Clock({ runStep, onReturnFromAway: emptyRestaurant }, timeData);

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
// The game can open in a tab that's already hidden.
updatePlayerPresence();
setInterval(() => clock.update(Date.now()), SECONDS_PER_STEP * 1000);

function updatePlayerPresence(): void {
  if (document.hidden) {
    clock.playerLeft(Date.now());
  } else {
    clock.playerReturned(Date.now());
  }
}

function runStep(): void {
  kitchen.markFinishedDishesReady(Date.now());
  customers.update(SECONDS_PER_STEP);
  waiters.update(SECONDS_PER_STEP);
  plates.update(SECONDS_PER_STEP);
}

function emptyRestaurant(): void {
  customers.removeAll();
  waiters.removeAll();
  plates.removeAll();
}

function getElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`index.html has no element with the id "${id}"`);
  }
  return element;
}
