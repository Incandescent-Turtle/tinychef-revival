import type { Events } from "../kernel/events";

/** Times are in seconds. */
export interface PlateData {
  /** How long a full plate of food lasts. */
  eatingTime: number;
  cleaningTime: number;
}

export type PlateState = "full" | "halfEaten" | "dirty" | "beingCleaned";

export interface Plate {
  recipeId: string;
  state: PlateState;
  secondsOfFoodLeft: number;
  /** Only counts down while it's being cleaned. */
  secondsUntilClean: number;
}

export class PlateManager {
  private readonly plates: Record<string, Plate> = {};
  private readonly data: PlateData;
  private readonly events: Events;

  constructor(data: PlateData, events: Events) {
    this.data = data;
    this.events = events;
  }

  /** In seconds. */
  get cleaningTime(): number {
    return this.data.cleaningTime;
  }

  /** The plate on each table, by table id. A table that isn't listed has none. */
  get platesByTableId(): Readonly<Record<string, Readonly<Plate>>> {
    return this.plates;
  }

  /** Whether there's any plate on the table, full or dirty. */
  hasPlate(tableId: string): boolean {
    return this.plates[tableId] !== undefined;
  }

  /** Whether there's something to eat on the table. */
  hasFood(tableId: string): boolean {
    const state = this.plates[tableId]?.state;
    return state === "full" || state === "halfEaten";
  }

  /** True until the plate has been cleaned away. */
  hasDirtyPlate(tableId: string): boolean {
    const state = this.plates[tableId]?.state;
    return state === "dirty" || state === "beingCleaned";
  }

  isBeingCleaned(tableId: string): boolean {
    return this.plates[tableId]?.state === "beingCleaned";
  }

  /** Puts a full plate on the table, replacing any plate that's already there. */
  putFoodOnTable(tableId: string, recipeId: string): void {
    this.plates[tableId] = {
      recipeId,
      state: "full",
      secondsOfFoodLeft: this.data.eatingTime,
      secondsUntilClean: this.data.cleaningTime,
    };
    this.events.emit("foodPutOnTable", { tableId, recipeId });
  }

  eatFrom(tableId: string, seconds: number): void {
    const plate = this.plates[tableId];
    if (!plate || !this.hasFood(tableId)) {
      return;
    }

    plate.secondsOfFoodLeft -= seconds;
    // As in the original, the food is gone below 0, not at 0. A meal of 15 seconds, eaten 1 second at a time, takes 16.
    if (plate.secondsOfFoodLeft < 0) {
      plate.state = "dirty";
      this.events.emit("plateEmptied", { tableId, recipeId: plate.recipeId });
    } else if (plate.secondsOfFoodLeft <= this.data.eatingTime / 2) {
      plate.state = "halfEaten";
    }
  }

  /** Returns false if there's no dirty plate, or someone is already cleaning it. */
  startCleaning(tableId: string): boolean {
    const plate = this.plates[tableId];
    if (plate?.state !== "dirty") {
      return false;
    }
    plate.state = "beingCleaned";
    return true;
  }

  /** Call this on every step of the game. */
  update(seconds: number): void {
    for (const [tableId, plate] of Object.entries(this.plates)) {
      if (plate.state === "beingCleaned") {
        this.continueCleaning(tableId, plate, seconds);
      }
    }
  }

  /** Clears every table at once. */
  removeAll(): void {
    for (const tableId of Object.keys(this.plates)) {
      delete this.plates[tableId];
    }
  }

  private continueCleaning(tableId: string, plate: Plate, seconds: number): void {
    plate.secondsUntilClean -= seconds;
    if (plate.secondsUntilClean <= 0) {
      delete this.plates[tableId];
      this.events.emit("plateCleaned", { tableId });
    }
  }
}
