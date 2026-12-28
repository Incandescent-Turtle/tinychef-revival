import { getDistance, type Position, type Tile } from "../kernel/position";
import { pickRandom } from "../kernel/pickRandom";
import type { Person } from "./Person";
import type { Furniture, Restaurant } from "./Restaurant";

/** Distances are in tiles. */
export interface IdleSpotData {
  /** An idle waiter this close to a serving table stays where they are. */
  maxIdleDistanceFromServingTable: number;
  minDistanceBetweenIdleWaiters: number;
}

export class Waiter {
  readonly id: string;
  readonly person: Person;
  private readonly restaurant: Restaurant;
  private readonly idleSpotData: IdleSpotData;
  private readonly getOtherWaiters: () => Waiter[];

  constructor(
    id: string,
    person: Person,
    restaurant: Restaurant,
    idleSpotData: IdleSpotData,
    getOtherWaiters: () => Waiter[],
  ) {
    this.id = id;
    this.person = person;
    this.restaurant = restaurant;
    this.idleSpotData = idleSpotData;
    this.getOtherWaiters = getOtherWaiters;
  }

  update(seconds: number): void {
    this.person.update(seconds);
    if (this.person.isReadyToThink) {
      this.think();
    }
  }

  private think(): void {
    if (!this.canStayHere()) {
      this.tryToSetPathToIdleSpot();
    }
  }

  private canStayHere(): boolean {
    const { position } = this.person;
    return this.isNearServingTable(position) && !this.isTakenByAnotherWaiter(position);
  }

  private isNearServingTable(position: Position): boolean {
    return this.restaurant
      .getFurnitureOfKind("servingTable")
      .some((servingTable) => getDistance(position, servingTable) <= this.idleSpotData.maxIdleDistanceFromServingTable);
  }

  private isTakenByAnotherWaiter(position: Position): boolean {
    return this.getOtherWaiters().some(
      ({ person }) =>
        !person.isWalking &&
        getDistance(position, person.position) < this.idleSpotData.minDistanceBetweenIdleWaiters,
    );
  }

  /** Stays put if every spot is taken or blocked. */
  private tryToSetPathToIdleSpot(): void {
    const path = this.findPathToIdleSpot();
    if (path) {
      this.person.setPath(path);
    }
  }

  /** Picks a random spot around the nearest serving table, or around the next nearest if that one has none. */
  private findPathToIdleSpot(): Tile[] | undefined {
    for (const servingTable of this.getServingTablesNearestFirst()) {
      const path = pickRandom(this.findPathsToIdleSpotsAround(servingTable));
      if (path) {
        return path;
      }
    }
    return undefined;
  }

  private getServingTablesNearestFirst(): Furniture[] {
    const { position } = this.person;
    const servingTables = this.restaurant.getFurnitureOfKind("servingTable");
    return servingTables.sort((a, b) => getDistance(position, a) - getDistance(position, b));
  }

  private findPathsToIdleSpotsAround(servingTable: Furniture): Tile[][] {
    const paths: Tile[][] = [];
    for (const tile of this.restaurant.getWalkableTilesAround(servingTable)) {
      if (this.isTakenByAnotherWaiter(tile)) {
        continue;
      }
      const path = this.restaurant.findPath(this.person.position, tile);
      if (path) {
        paths.push(path);
      }
    }
    return paths;
  }
}
