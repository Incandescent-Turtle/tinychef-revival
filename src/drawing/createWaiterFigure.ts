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
const POSES: Pose[] = ["standing", "carrying", "cleaning"];
const SHIRT_COLOR = "#2f3140";
const APRON_COLOR = "#ffffff";
const PLATE_COLOR = "#ffffff";
const LID_COLOR = "#b9bec9";
const CLOTH_COLOR = "#7fb7d6";

/** Uses the images of a random waiter, or a simple drawn figure with an apron if there aren't any. */
export function createWaiterFigure(): PersonFigure {
  const look = pickLookWithImages(LOOKS, POSES);
  if (look) {
    return createPersonFigure(createPoseImages(look, POSES));
  }

  return createPersonFigure({
    standing: createStandingWaiter(),
    carrying: createCarryingWaiter(),
    cleaning: createCleaningWaiter(),
  });
}

function createStandingWaiter(): Container {
  const waiter = new Container();
  waiter.addChild(createStandingPerson(SHIRT_COLOR), createApron());
  return waiter;
}

function createCarryingWaiter(): Container {
  const waiter = createStandingWaiter();
  waiter.addChild(createCoveredDish());
  return waiter;
}

function createCleaningWaiter(): Container {
  const waiter = createStandingWaiter();
  waiter.addChild(createArmWithCloth());
  return waiter;
}

/** Covers the front of a standing person, from their chest to their knees. */
function createApron(): Graphics {
  const apron = new Graphics();
  apron.rect(-5, -32, 10, 10).fill(APRON_COLOR);
  apron.roundRect(-9, -23, 18, 16, 3).fill(APRON_COLOR);
  return apron;
}

/** A plate with a lid, held in front of the chest. The lid hides the food, so it suits every recipe. */
function createCoveredDish(): Graphics {
  const dish = new Graphics();
  dish.ellipse(0, -22, 14, 4).fill(PLATE_COLOR).stroke({ color: LID_COLOR, width: 1 });
  dish.moveTo(-10, -23).arc(0, -23, 10, Math.PI, 0).closePath().fill(LID_COLOR);
  dish.circle(0, -34, 2).fill(LID_COLOR);
  return dish;
}

/** An arm reaching out to one side, with a cloth in its hand. */
function createArmWithCloth(): Graphics {
  const arm = new Graphics();
  arm.moveTo(-8, -31).lineTo(-20, -25).stroke({ color: SHIRT_COLOR, width: 6, cap: "round" });
  arm.roundRect(-28, -26, 11, 7, 2).fill(CLOTH_COLOR);
  return arm;
}
