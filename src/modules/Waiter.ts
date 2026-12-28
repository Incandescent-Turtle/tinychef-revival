import type { Tile } from "../kernel/position";
import type { IdleSpotFinder } from "./IdleSpotFinder";
import type { Person } from "./Person";
import type { Restaurant } from "./Restaurant";

export class Waiter {
  readonly id: string;
  readonly person: Person;
  private readonly restaurant: Restaurant;
  private readonly idleSpotFinder: IdleSpotFinder;

  constructor(id: string, person: Person, restaurant: Restaurant, idleSpotFinder: IdleSpotFinder) {
    this.id = id;
    this.person = person;
    this.restaurant = restaurant;
    this.idleSpotFinder = idleSpotFinder;
  }

  update(seconds: number): void {
    this.person.update(seconds);
    if (this.person.isReadyToThink) {
      this.think();
    }
  }

  private think(): void {
    if (this.idleSpotFinder.canStayInPlace(this.person)) {
      return;
    }

    const path = this.idleSpotFinder.findPathToIdleSpot(this.person) ?? this.findPathToRandomPlace();
    if (path) {
      this.person.setPath(path);
    }
  }

  /** Waiters wander like this while every idle spot is taken or blocked. */
  private findPathToRandomPlace(): Tile[] | undefined {
    return this.restaurant.findPathBeside(this.person.position, this.restaurant.pickRandomTile());
  }
}
