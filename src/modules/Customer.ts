import type { Events } from "../kernel/events";
import type { Position } from "../kernel/position";
import type { Economy } from "./Economy";
import type { Kitchen } from "./Kitchen";
import type { Person } from "./Person";
import type { PlateManager } from "./PlateManager";
import type { Popularity } from "./Popularity";
import type { Restaurant } from "./Restaurant";
import type { TableClaims } from "./TableClaims";

export interface CustomerModules {
  restaurant: Restaurant;
  kitchen: Kitchen;
  plates: PlateManager;
  economy: Economy;
  popularity: Popularity;
  tableClaims: TableClaims;
}

export interface SeatChoice {
  seatId: string;
  path: Position[];
}

/** How many seconds customers wait for each thing before they give up. */
export interface CustomerPatience {
  waitForSeatTime: number;
  /** For customers whose seat has no table. */
  waitForTableTime: number;
  waitForCleanTableTime: number;
  waitForFoodTime: number;
}

type CustomerState =
  | "arriving"
  | "waitingForSeat"
  | "walkingToSeat"
  | "waitingForTable"
  | "waitingForCleanTable"
  | "waitingForFood"
  | "eating"
  | "finishedEating"
  | "waitingForWayOut"
  | "walkingToDoor"
  | "walkingOutOfDoor"
  | "gone";

/** The states where a customer gives up if they wait too long. */
type WaitingState = "waitingForSeat" | "waitingForTable" | "waitingForCleanTable" | "waitingForFood";

const SEATED_STATES: CustomerState[] = [
  "waitingForTable",
  "waitingForCleanTable",
  "waitingForFood",
  "eating",
  "finishedEating",
];

export class Customer {
  readonly id: string;
  readonly person: Person;
  private readonly modules: CustomerModules;
  private readonly patience: CustomerPatience;
  private readonly events: Events;
  private readonly pickSeat: (from: Position) => SeatChoice | undefined;
  private state: CustomerState = "arriving";
  private chosenSeatId: string | undefined;
  private secondsUntilGivingUp = 0;

  constructor(
    id: string,
    person: Person,
    modules: CustomerModules,
    patience: CustomerPatience,
    events: Events,
    pickSeat: (from: Position) => SeatChoice | undefined,
  ) {
    this.id = id;
    this.person = person;
    this.modules = modules;
    this.patience = patience;
    this.events = events;
    this.pickSeat = pickSeat;
  }

  get isSeated(): boolean {
    return SEATED_STATES.includes(this.state);
  }

  /** True once they've walked out of the door. */
  get isGone(): boolean {
    return this.state === "gone";
  }

  /** The seat they're sitting on or walking to. */
  get seatId(): string | undefined {
    return this.chosenSeatId;
  }

  /** The table at their seat, if there is one. */
  get tableId(): string | undefined {
    return this.chosenSeatId && this.modules.restaurant.tableIdBySeatId[this.chosenSeatId];
  }

  update(seconds: number): void {
    this.person.update(seconds);
    if (this.person.isReadyToThink) {
      this.think();
    }
  }

  /** People don't think while walking, so a customer who thinks in a walking state has arrived. */
  private think(): void {
    switch (this.state) {
      case "arriving":
        if (!this.tryToSetPathToSeat()) {
          this.startWaiting("waitingForSeat", this.patience.waitForSeatTime);
        }
        break;
      case "waitingForSeat":
        if (!this.tryToSetPathToSeat()) {
          this.waitOrGiveUp();
        }
        break;
      case "walkingToSeat":
        this.sitDown();
        break;
      case "waitingForTable":
        this.waitOrGiveUp();
        break;
      case "waitingForCleanTable":
        this.checkForCleanTable();
        break;
      case "waitingForFood":
        this.checkForFood();
        break;
      case "eating":
        this.eat();
        break;
      case "finishedEating":
        this.leave();
        break;
      case "waitingForWayOut":
        this.tryToSetPathToDoor();
        break;
      case "walkingToDoor":
        this.setPathOutOfDoor();
        break;
      case "walkingOutOfDoor":
        this.state = "gone";
        break;
      case "gone":
        break;
    }
  }

  /** Returns false, and stays put, if there's no free seat they can walk to. */
  private tryToSetPathToSeat(): boolean {
    const choice = this.pickSeat(this.person.position);
    if (!choice) {
      return false;
    }
    this.chosenSeatId = choice.seatId;
    this.person.setPath(choice.path);
    this.state = "walkingToSeat";
    return true;
  }

  private sitDown(): void {
    const { plates, tableClaims } = this.modules;
    if (!this.tableId) {
      this.startWaiting("waitingForTable", this.patience.waitForTableTime);
    } else if (plates.hasDirtyPlate(this.tableId) && !tableClaims.isClaimed(this.tableId)) {
      this.startWaiting("waitingForCleanTable", this.patience.waitForCleanTableTime);
    } else {
      // A dirty table is fine if a waiter is already on their way to clean it.
      this.startWaiting("waitingForFood", this.patience.waitForFoodTime);
    }
  }

  private checkForCleanTable(): void {
    if (this.tableId && !this.modules.plates.hasDirtyPlate(this.tableId)) {
      this.startWaiting("waitingForFood", this.patience.waitForFoodTime);
    } else {
      this.waitOrGiveUp();
    }
  }

  private checkForFood(): void {
    if (this.tableId && this.modules.plates.hasFood(this.tableId)) {
      this.state = "eating";
    } else {
      this.waitOrGiveUp();
    }
  }

  /** Eats until the food is gone, and then pays for it. */
  private eat(): void {
    const { plates } = this.modules;
    const plate = this.tableId && plates.platesByTableId[this.tableId];
    if (!this.tableId || !plate) {
      return;
    }

    plates.eatFrom(this.tableId, this.person.thinkInterval);
    if (!plates.hasFood(this.tableId)) {
      this.payFor(plate.recipeId);
      this.state = "finishedEating";
    }
  }

  private payFor(recipeId: string): void {
    const { kitchen, economy, popularity } = this.modules;
    const amount = kitchen.getRecipe(recipeId).servingPrice;
    economy.earn({ amount, source: "meal" });
    popularity.raiseAfterPaidMeal();
    this.events.emit("customerPaid", { customerId: this.id, amount });
  }

  private startWaiting(state: WaitingState, seconds: number): void {
    this.state = state;
    this.secondsUntilGivingUp = seconds;
  }

  private waitOrGiveUp(): void {
    this.secondsUntilGivingUp -= this.person.thinkInterval;
    // As in the original, they give up below 0, not at 0. A wait of 5 takes 6 thinks, which is 5 to 6 seconds.
    if (this.secondsUntilGivingUp < 0) {
      this.giveUp();
    }
  }

  private giveUp(): void {
    this.modules.popularity.lowerAfterCustomerGivesUp();
    this.leave();
  }

  /** Frees their seat and sets off for the door. */
  private leave(): void {
    this.chosenSeatId = undefined;
    if (!this.tryToSetPathToDoor()) {
      this.state = "waitingForWayOut";
    }
  }

  /** Returns false, and stays put, if the way is blocked. */
  private tryToSetPathToDoor(): boolean {
    const { restaurant } = this.modules;
    const path = restaurant.findPath(this.person.position, restaurant.door.inside);
    if (!path) {
      return false;
    }

    const isAlreadyAtDoor = path.length === 0;
    if (isAlreadyAtDoor) {
      this.setPathOutOfDoor();
      return true;
    }
    this.person.setPath(path);
    this.state = "walkingToDoor";
    return true;
  }

  private setPathOutOfDoor(): void {
    this.person.setPath([this.modules.restaurant.door.outside]);
    this.state = "walkingOutOfDoor";
  }
}
