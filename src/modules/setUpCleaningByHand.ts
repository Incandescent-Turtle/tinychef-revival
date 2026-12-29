import type { Events } from "../kernel/events";
import type { PlateManager } from "./PlateManager";
import type { WaiterManager } from "./WaiterManager";

export function setUpCleaningByHand(plates: PlateManager, waiters: WaiterManager, events: Events): void {
  events.on("furnitureClicked", ({ furnitureId, kind }) => {
    if (kind === "table" && plates.startCleaning(furnitureId)) {
      waiters.cancelWalkToDirtyTable(furnitureId);
    }
  });
}
