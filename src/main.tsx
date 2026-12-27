import { render } from "preact";
import { App } from "./ui/App";
import { createWorld } from "./world/createWorld";
import "./style.css";

const world = await createWorld(findElement("world"));
render(<App onLightsChange={world.setLights} />, findElement("ui"));

function findElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html has no element with the id "${id}"`);
  return element;
}
