import { Assets, Container, Graphics, Sprite } from "pixi.js";
import { getPositionBetween } from "../kernel/position";
import type { Person } from "../modules/Person";
import { tileToScreen } from "./tilePosition";

const SHIRT_COLORS = ["#3d7ea6", "#d1495b", "#7a5ea8", "#3f8f6b", "#e09f3e"];
const SKIN_COLOR = "#e8b48c";
const TROUSERS_COLOR = "#4a4e69";
const SHADOW_COLOR = "#000000";

// Sizes are in pixels.
const LEG_LENGTH = 14;
const BODY_WIDTH = 20;
const BODY_HEIGHT = 24;
const HEAD_RADIUS = 9;
const SEAT_HEIGHT = 18;

const CUSTOMER_LOOKS = ["customer1", "customer2", "customer3", "customer4", "customer5"];
/** How far the bottom edge of a person's image is below the middle of their tile. */
const IMAGE_BOTTOM = 16;

export interface PersonFigure {
  container: Container;
  standing: Container;
  sitting: Container;
}

/** Uses the images of a random customer, or a simple drawn figure if there aren't any. (0, 0) is the floor between their feet. */
export function createPersonFigure(): PersonFigure {
  const looksWithImages = CUSTOMER_LOOKS.filter((look) => Assets.cache.has(`person.${look}.standing`));
  const look = pickRandom(looksWithImages);
  const shirtColor = pickRandom(SHIRT_COLORS)!;
  const standing = look ? createPersonImage(`person.${look}.standing`) : createStandingFigure(shirtColor);
  const sitting = look ? createPersonImage(`person.${look}.sitting`) : createSittingFigure(shirtColor);

  // Lets clicks through to the furniture behind them.
  const container = new Container({ eventMode: "none" });
  container.addChild(standing, sitting);
  return { container, standing, sitting };
}

/** Undefined if the list is empty. */
function pickRandom(list: string[]): string | undefined {
  return list[Math.floor(Math.random() * list.length)];
}

function createPersonImage(imageId: string): Sprite {
  const sprite = new Sprite(Assets.get(imageId));
  sprite.anchor.set(0.5, 1);
  sprite.y = IMAGE_BOTTOM;
  return sprite;
}

function createStandingFigure(shirtColor: string): Container {
  const legs = new Graphics();
  legs.ellipse(0, 0, 13, 6).fill({ color: SHADOW_COLOR, alpha: 0.15 });
  legs.rect(-7, -LEG_LENGTH, 6, LEG_LENGTH).fill(TROUSERS_COLOR);
  legs.rect(1, -LEG_LENGTH, 6, LEG_LENGTH).fill(TROUSERS_COLOR);

  const upperBody = createUpperBody(shirtColor);
  upperBody.y = -LEG_LENGTH;

  const figure = new Container();
  figure.addChild(legs, upperBody);
  return figure;
}

/** The chair hides their legs, so only the upper body is drawn. */
function createSittingFigure(shirtColor: string): Container {
  const upperBody = createUpperBody(shirtColor);
  upperBody.y = -SEAT_HEIGHT;

  const figure = new Container();
  figure.addChild(upperBody);
  return figure;
}

function createUpperBody(shirtColor: string): Graphics {
  const upperBody = new Graphics();
  upperBody.roundRect(-BODY_WIDTH / 2, -BODY_HEIGHT, BODY_WIDTH, BODY_HEIGHT, 7).fill(shirtColor);
  upperBody.circle(0, -BODY_HEIGHT - HEAD_RADIUS + 2, HEAD_RADIUS).fill(SKIN_COLOR);
  return upperBody;
}

/**
 * Moves the figure to where the person is, and sits it down when they do.
 * `fractionOfStep` comes from `Clock.getFractionOfStep`.
 */
export function updatePersonFigure(
  figure: PersonFigure,
  person: Person,
  isSeated: boolean,
  fractionOfStep: number,
): void {
  const { container, standing, sitting } = figure;
  const { column, row } = getPositionBetween(person.previousPosition, person.position, fractionOfStep);
  const position = tileToScreen(column, row);
  container.position.set(position.x, position.y);
  // Just in front of a chair on the same tile.
  container.zIndex = position.y + 1;

  standing.visible = !isSeated;
  sitting.visible = isSeated;
}
