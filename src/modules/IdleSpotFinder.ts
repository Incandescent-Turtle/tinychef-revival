import { pickRandom } from "../kernel/pickRandom";
import { getDistance, type Position, type Tile } from "../kernel/position";
import type { Person } from "./Person";
import type { Furniture, Restaurant } from "./Restaurant";

/** Distances are in tiles. */
export interface IdleSpotData {
  /** An idle waiter this close to a serving table stays where they are. */
  maxIdleDistanceFromServingTable: number;
  minDistanceBetweenIdleWaiters: number;
}

/** Finds places for waiters to stand when they have nothing to do: around the serving tables, and not on top of each other. */
export class IdleSpotFinder {
  private readonly restaurant: Restaurant;
  private readonly data: IdleSpotData;
  private readonly getAllWaiters: () => Person[];

  constructor(restaurant: Restaurant, data: IdleSpotData, getAllWaiters: () => Person[]) {
    this.restaurant = restaurant;
    this.data = data;
    this.getAllWaiters = getAllWaiters;
  }

  /** Whether the waiter is already standing in a good place. */
  canStayInPlace(waiter: Person): boolean {
    const hasServingTables = this.restaurant.getFurnitureOfKind("servingTable").length > 0;
    if (!hasServingTables) {
      // There's nothing to stand beside, so anywhere will do.
      return true;
    }
    return this.isNearServingTable(waiter.position) && !this.isTakenByAnotherWaiter(waiter.position, waiter);
  }

  /**
   * Picks a random spot around the nearest serving table, or around the next nearest if that one has none.
   * Undefined if every spot is taken or blocked.
   */
  findPathToIdleSpot(waiter: Person): Tile[] | undefined {
    for (const servingTable of this.getServingTablesNearestFirst(waiter.position)) {
      const path = pickRandom(this.findPathsToSpotsAround(servingTable, waiter));
      if (path) {
        return path;
      }
    }
    return undefined;
  }

  private isNearServingTable(position: Position): boolean {
    return this.restaurant
      .getFurnitureOfKind("servingTable")
      .some((servingTable) => getDistance(position, servingTable) <= this.data.maxIdleDistanceFromServingTable);
  }

  private isTakenByAnotherWaiter(position: Position, waiter: Person): boolean {
    return this.getAllWaiters().some(
      (otherWaiter) =>
        otherWaiter !== waiter &&
        !otherWaiter.isWalking &&
        getDistance(position, otherWaiter.position) < this.data.minDistanceBetweenIdleWaiters,
    );
  }

  private getServingTablesNearestFirst(position: Position): Furniture[] {
    const servingTables = this.restaurant.getFurnitureOfKind("servingTable");
    return servingTables.sort((a, b) => getDistance(position, a) - getDistance(position, b));
  }

  private findPathsToSpotsAround(servingTable: Furniture, waiter: Person): Tile[][] {
    const paths: Tile[][] = [];
    for (const tile of this.restaurant.getWalkableTilesAround(servingTable)) {
      if (this.isTakenByAnotherWaiter(tile, waiter)) {
        continue;
      }
      const path = this.restaurant.findPath(waiter.position, tile);
      if (path) {
        paths.push(path);
      }
    }
    return paths;
  }
}
