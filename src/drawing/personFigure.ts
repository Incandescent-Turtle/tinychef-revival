import { Assets, Container, Graphics, Sprite } from "pixi.js";
import { pickRandom } from "../kernel/pickRandom";
import { getPositionBetween } from "../kernel/position";
import type { Person } from "../modules/Person";
import { tileToScreen } from "./tilePosition";

const SKIN_COLOR = "#e8b48c";
const TROUSERS_COLOR = "#4a4e69";
const SHADOW_COLOR = "#000000";

// Sizes are in pixels.
const LEG_LENGTH = 14;
const BODY_WIDTH = 20;
const BODY_HEIGHT = 24;
const HEAD_RADIUS = 9;
const SEAT_HEIGHT = 18;

/** How far the bottom edge of a person's image is below the middle of their tile. */
const IMAGE_BOTTOM = 16;

export type Pose = "standing" | "sitting" | "carrying" | "cleaning";

/** A drawing for each pose the person can be in. (0, 0) is the floor between their feet. */
type PoseDrawings = Partial<Record<Pose, Container>>;

export interface PersonFigure {
  container: Container;
  poseDrawings: PoseDrawings;
}

export function createPersonFigure(poseDrawings: PoseDrawings): PersonFigure {
  // Lets clicks through to the furniture behind them.
  const container = new Container({ eventMode: "none" });
  container.addChild(...Object.values(poseDrawings));
  return { container, poseDrawings };
}

/** Moves the figure to where the person is, and shows only the given pose. `fractionOfStep` comes from `Clock.getFractionOfStep`. */
export function updatePersonFigure(
  { container, poseDrawings }: PersonFigure,
  person: Person,
  currentPose: Pose,
  fractionOfStep: number,
): void {
  const { column, row } = getPositionBetween(person.previousPosition, person.position, fractionOfStep);
  const position = tileToScreen(column, row);
  container.position.set(position.x, position.y);
  // Just in front of a chair on the same tile.
  container.zIndex = position.y + 1;

  for (const [pose, drawing] of Object.entries(poseDrawings)) {
    drawing.visible = pose === currentPose;
  }
}

/** A random look that has an image for every pose, or undefined if none do. */
export function pickLookWithImages(looks: string[], poses: Pose[]): string | undefined {
  const looksWithImages = looks.filter((look) => poses.every((pose) => Assets.cache.has(getImageId(look, pose))));
  return pickRandom(looksWithImages);
}

export function createPoseImages(look: string, poses: Pose[]): PoseDrawings {
  const poseImages: PoseDrawings = {};
  for (const pose of poses) {
    poseImages[pose] = createPersonImage(getImageId(look, pose));
  }
  return poseImages;
}

function getImageId(look: string, pose: Pose): string {
  return `person.${look}.${pose}`;
}

function createPersonImage(imageId: string): Sprite {
  const sprite = new Sprite(Assets.get(imageId));
  sprite.anchor.set(0.5, 1);
  sprite.y = IMAGE_BOTTOM;
  return sprite;
}

export function createStandingPerson(shirtColor: string): Container {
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
export function createSittingPerson(shirtColor: string): Container {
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
