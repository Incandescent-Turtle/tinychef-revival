import { createWorld } from "./world/createWorld";
import "./style.css";

const worldElement = document.getElementById("world");
if (!worldElement) throw new Error('index.html has no element with the id "world"');

await createWorld(worldElement);
