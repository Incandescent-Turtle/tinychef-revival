import { Container, Graphics } from "pixi.js";
import type { Customer } from "../modules/Customer";
import { moveTowards } from "../modules/Person";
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

export interface CustomerDrawing {
  container: Container;
  legs: Graphics;
  upperBody: Graphics;
}

/** Draws a simple figure, until there are pictures of people. (0, 0) is the floor between their feet. */
export function createCustomerDrawing(): CustomerDrawing {
  const shirtColor = SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)];

  const legs = new Graphics();
  legs.ellipse(0, 0, 13, 6).fill({ color: SHADOW_COLOR, alpha: 0.15 });
  legs.rect(-7, -LEG_LENGTH, 6, LEG_LENGTH).fill(TROUSERS_COLOR);
  legs.rect(1, -LEG_LENGTH, 6, LEG_LENGTH).fill(TROUSERS_COLOR);

  const upperBody = new Graphics();
  upperBody.roundRect(-BODY_WIDTH / 2, -BODY_HEIGHT, BODY_WIDTH, BODY_HEIGHT, 7).fill(shirtColor);
  upperBody.circle(0, -BODY_HEIGHT - HEAD_RADIUS + 2, HEAD_RADIUS).fill(SKIN_COLOR);

  // Lets clicks through to the furniture behind them.
  const container = new Container({ eventMode: "none" });
  container.addChild(legs, upperBody);
  return { container, legs, upperBody };
}

/**
 * Moves the drawing to where the customer is, and sits it down when they do.
 * `fractionOfStep` comes from `Clock.getFractionOfStep`.
 */
export function updateCustomerDrawing(
  drawing: CustomerDrawing,
  customer: Customer,
  fractionOfStep: number,
): void {
  const { container, legs, upperBody } = drawing;
  const { column, row } = moveTowards(customer.previousPosition, customer.position, fractionOfStep);
  const position = tileToScreen(column, row);
  container.position.set(position.x, position.y);
  // Just in front of a chair on the same tile.
  container.zIndex = position.y + 1;

  legs.visible = !customer.isSeated;
  upperBody.y = customer.isSeated ? -SEAT_HEIGHT : -LEG_LENGTH;
}
