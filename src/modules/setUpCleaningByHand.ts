import type { Events } from "../kernel/events";
import type { PlateManager } from "./PlateManager";

export function setUpCleaningByHand(plates: PlateManager, events: Events): void {
  events.on("furnitureClicked", ({ furnitureId, kind }) => {
    if (kind === "table") {
      plates.startCleaning(furnitureId);
    }
  });
}
