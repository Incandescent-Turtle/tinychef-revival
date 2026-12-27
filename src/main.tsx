import { render } from "preact";
import { Events } from "./kernel/events";
import { loadJson } from "./kernel/loadJson";
import { Economy } from "./modules/Economy";
import { Kitchen, type Recipe } from "./modules/Kitchen";
import { Restaurant, type Room } from "./modules/Restaurant";
import { App } from "./ui/App";
import { createWorld } from "./world/createWorld";
import "./style.css";

const STARTING_ROOM_URL = "packs/base/room.json";
const RECIPES_URL = "packs/base/recipes.json";
const NEW_GAME_URL = "packs/base/newGame.json";
const STEPS_PER_SECOND = 10;

const room = await loadJson<Room>(STARTING_ROOM_URL);
const recipes = await loadJson<Recipe[]>(RECIPES_URL);
const newGame = await loadJson<{ coins: number }>(NEW_GAME_URL);
const events = new Events();
const restaurant = new Restaurant(room);
const servingTableIds = restaurant.getFurnitureOfKind("servingTable").map(({ id }) => id);
const economy = new Economy(newGame.coins, events);
const kitchen = new Kitchen(recipes, servingTableIds, economy, events);

await createWorld(getElement("world"), restaurant, kitchen, events);
render(
  <App recipes={recipes} kitchen={kitchen} economy={economy} events={events} />,
  getElement("ui"),
);

setInterval(() => kitchen.finishReadyDishes(Date.now()), 1000 / STEPS_PER_SECOND);

function getElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html has no element with the id "${id}"`);
  return element;
}
