import type { Events } from "../kernel/events";
import { IdleSpotFinder, type IdleSpotData } from "./IdleSpotFinder";
import { Person, type PersonData } from "./Person";
import type { Restaurant } from "./Restaurant";
import { Waiter } from "./Waiter";

export interface WaiterData extends IdleSpotData {
  /** Seconds between checks for whether another waiter should come in. */
  arrivalCheckInterval: number;
}

export class WaiterManager {
  private waiters: Waiter[] = [];
  private readonly restaurant: Restaurant;
  /** Waiters come in until there are this many. */
  private readonly waiterCount: number;
  private readonly waiterData: WaiterData;
  private readonly personData: PersonData;
  private readonly events: Events;
  private readonly idleSpotFinder: IdleSpotFinder;
  private secondsUntilArrivalCheck: number;
  private arrivalCount = 0;

  constructor(
    restaurant: Restaurant,
    waiterCount: number,
    waiterData: WaiterData,
    personData: PersonData,
    events: Events,
  ) {
    this.restaurant = restaurant;
    this.waiterCount = waiterCount;
    this.waiterData = waiterData;
    this.personData = personData;
    this.events = events;
    this.idleSpotFinder = new IdleSpotFinder(restaurant, waiterData, () =>
      this.waiters.map(({ person }) => person),
    );
    this.secondsUntilArrivalCheck = waiterData.arrivalCheckInterval;
  }

  get list(): readonly Waiter[] {
    return this.waiters;
  }

  /** Call this on every step of the game. */
  update(seconds: number): void {
    this.updateArrivals(seconds);
    for (const waiter of this.waiters) {
      waiter.update(seconds);
    }
  }

  /** Clears out every waiter at once. They come back in as usual. */
  removeAll(): void {
    const removedWaiters = this.waiters;
    this.waiters = [];
    for (const { id } of removedWaiters) {
      this.events.emit("waiterLeft", { waiterId: id });
    }
  }

  private updateArrivals(seconds: number): void {
    this.secondsUntilArrivalCheck -= seconds;
    if (this.secondsUntilArrivalCheck > 0) {
      return;
    }
    this.secondsUntilArrivalCheck += this.waiterData.arrivalCheckInterval;

    if (this.waiters.length < this.waiterCount) {
      this.letWaiterIn();
    }
  }

  private letWaiterIn(): void {
    const waiter = this.createWaiter();
    this.waiters.push(waiter);
    this.events.emit("waiterArrived", { waiterId: waiter.id });
  }

  private createWaiter(): Waiter {
    this.arrivalCount += 1;
    const id = `waiter${this.arrivalCount}`;
    const { outside, inside } = this.restaurant.door;
    const person = new Person(outside, this.personData);
    person.setPath([inside]);
    return new Waiter(id, person, this.restaurant, this.idleSpotFinder);
  }
}
