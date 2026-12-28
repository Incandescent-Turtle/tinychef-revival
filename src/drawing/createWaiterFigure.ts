import { Container, Graphics } from "pixi.js";
import {
  createPersonFigure,
  createPoseImages,
  createStandingPerson,
  pickLookWithImages,
  type PersonFigure,
  type Pose,
} from "./personFigure";

const LOOKS = ["waiter1", "waiter2"];
const POSES: Pose[] = ["standing"];
const SHIRT_COLOR = "#2f3140";
const APRON_COLOR = "#ffffff";

/** Uses the images of a random waiter, or a simple drawn figure with an apron if there aren't any. */
export function createWaiterFigure(): PersonFigure {
  const look = pickLookWithImages(LOOKS, POSES);
  if (look) {
    return createPersonFigure(createPoseImages(look, POSES));
  }

  const standing = new Container();
  standing.addChild(createStandingPerson(SHIRT_COLOR), createApron());
  return createPersonFigure({ standing });
}

/** Covers the front of a standing person, from their chest to their knees. */
function createApron(): Graphics {
  const apron = new Graphics();
  apron.rect(-5, -32, 10, 10).fill(APRON_COLOR);
  apron.roundRect(-9, -23, 18, 16, 3).fill(APRON_COLOR);
  return apron;
}
