import type { Events } from "../kernel/events";
import type { CustomerManager } from "./CustomerManager";
import { IdleSpotFinder, type IdleSpotData } from "./IdleSpotFinder";
import { Person, type PersonData } from "./Person";
import { ServingTablePicker, type ServingTablePickerData } from "./ServingTablePicker";
import { TableJobFinder } from "./TableJobFinder";
import { Waiter, type WaiterModules } from "./Waiter";

export interface WaiterManagerModules extends WaiterModules {
  customers: CustomerManager;
}

export interface WaiterData extends IdleSpotData, ServingTablePickerData {
  /** Seconds between checks for whether another waiter should come in. */
  arrivalCheckInterval: number;
}

export class WaiterManager {
  private waiters: Waiter[] = [];
  private readonly modules: WaiterManagerModules;
  /** Waiters come in until there are this many. */
  private readonly waiterCount: number;
  private readonly waiterData: WaiterData;
  private readonly personData: PersonData;
  private readonly events: Events;
  private readonly tableJobFinder: TableJobFinder;
  private readonly idleSpotFinder: IdleSpotFinder;
  private readonly servingTablePicker: ServingTablePicker;
  private secondsUntilArrivalCheck: number;
  private arrivalCount = 0;

  constructor(
    modules: WaiterManagerModules,
    waiterCount: number,
    waiterData: WaiterData,
    personData: PersonData,
    events: Events,
  ) {
    this.modules = modules;
    this.waiterCount = waiterCount;
    this.waiterData = waiterData;
    this.personData = personData;
    this.events = events;
    this.tableJobFinder = new TableJobFinder(
      modules.restaurant,
      modules.plates,
      modules.customers,
      modules.tableClaims,
    );
    this.idleSpotFinder = new IdleSpotFinder(modules.restaurant, waiterData, () =>
      this.waiters.map(({ person }) => person),
    );
    this.servingTablePicker = new ServingTablePicker(modules.restaurant, modules.kitchen, waiterData);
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

  cancelWalkToDirtyTable(tableId: string): void {
    for (const waiter of this.waiters) {
      waiter.cancelWalkToDirtyTable(tableId);
    }
  }

  /** Clears out every waiter at once. They come back in as usual. */
  removeAll(): void {
    const removedWaiters = this.waiters;
    this.waiters = [];
    this.modules.tableClaims.releaseAll();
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
    const { outside, inside } = this.modules.restaurant.door;
    const person = new Person(outside, this.personData);
    person.setPath([inside]);
    return new Waiter(
      id,
      person,
      this.modules,
      this.tableJobFinder,
      this.servingTablePicker,
      this.idleSpotFinder,
    );
  }
}
