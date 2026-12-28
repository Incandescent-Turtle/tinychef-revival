import { pickRandom } from "../kernel/pickRandom";
import { getDistance, sortNearestFirst, type Position, type Tile } from "../kernel/position";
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

  /** To a free spot, or to a random place in the room if there isn't one, so they wander until there is. */
  findPathForIdleWaiter(waiter: Person): Tile[] | undefined {
    return this.findPathToFreeSpot(waiter) ?? this.findPathToRandomPlace(waiter);
  }

  /**
   * Picks a random spot around the nearest serving table, or around the next nearest if that one has none.
   * Undefined if every spot is taken or blocked.
   */
  private findPathToFreeSpot(waiter: Person): Tile[] | undefined {
    const servingTables = this.restaurant.getFurnitureOfKind("servingTable");
    for (const servingTable of sortNearestFirst(servingTables, waiter.position)) {
      const path = pickRandom(this.findPathsToSpotsAround(servingTable, waiter));
      if (path) {
        return path;
      }
    }
    return undefined;
  }

  private findPathToRandomPlace(waiter: Person): Tile[] | undefined {
    return this.restaurant.findPathBeside(waiter.position, this.restaurant.pickRandomTile());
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
