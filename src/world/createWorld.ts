import { Application } from "pixi.js";

const LIGHTS_ON_COLOR = "#f6e7cf";
const LIGHTS_OFF_COLOR = "#2b2433";

export interface World {
  setLights(on: boolean): void;
}

/** Starts PixiJS and fills the container with its canvas. */
export async function createWorld(container: HTMLElement): Promise<World> {
  const app = new Application();
  await app.init({
    background: LIGHTS_ON_COLOR,
    resizeTo: container,
    // Keeps the picture sharp on high-density screens.
    autoDensity: true,
    resolution: window.devicePixelRatio,
  });
  container.append(app.canvas);

  return {
    setLights(on) {
      app.renderer.background.color = on ? LIGHTS_ON_COLOR : LIGHTS_OFF_COLOR;
    },
  };
}
