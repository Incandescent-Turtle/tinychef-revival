import { pickRandom } from "../kernel/pickRandom";
import {
  createPersonFigure,
  createPoseImages,
  createSittingPerson,
  createStandingPerson,
  pickLookWithImages,
  type PersonFigure,
  type Pose,
} from "./personFigure";

const LOOKS = ["customer1", "customer2", "customer3", "customer4", "customer5"];
const POSES: Pose[] = ["standing", "sitting"];
const SHIRT_COLORS = ["#3d7ea6", "#d1495b", "#7a5ea8", "#3f8f6b", "#e09f3e"];

/** Uses the images of a random customer, or a simple drawn figure if there aren't any. */
export function createCustomerFigure(): PersonFigure {
  const look = pickLookWithImages(LOOKS, POSES);
  if (look) {
    return createPersonFigure(createPoseImages(look, POSES));
  }

  const shirtColor = pickRandom(SHIRT_COLORS)!;
  return createPersonFigure({
    standing: createStandingPerson(shirtColor),
    sitting: createSittingPerson(shirtColor),
  });
}
