import { render } from "preact";
import { Events } from "./kernel/events";
import { loadJson } from "./kernel/loadJson";
import { Kitchen, type Recipe } from "./modules/Kitchen";
import { App } from "./ui/App";
import { createWorld } from "./world/createWorld";
import "./style.css";

const RECIPES_URL = "packs/base/recipes.json";
const STEPS_PER_SECOND = 10;

const recipes = await loadJson<Recipe[]>(RECIPES_URL);
const events = new Events();
const kitchen = new Kitchen(recipes, events);

await createWorld(getElement("world"), kitchen, events);
render(<App recipes={recipes} kitchen={kitchen} events={events} />, getElement("ui"));

setInterval(() => kitchen.finishReadyDishes(Date.now()), 1000 / STEPS_PER_SECOND);

function getElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html has no element with the id "${id}"`);
  return element;
}
