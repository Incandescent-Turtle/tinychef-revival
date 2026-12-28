import type { Position } from "../kernel/position";
import type { Person } from "./Person";
import type { Popularity } from "./Popularity";
import type { Restaurant } from "./Restaurant";

/** The seat a customer chose, and the way there. */
export interface SeatChoice {
  seatId: string;
  path: Position[];
}

/** How many seconds customers wait for each thing before they give up. */
export interface CustomerPatience {
  waitForSeatTime: number;
  /** For customers whose seat has no table. */
  waitForTableTime: number;
  waitForFoodTime: number;
}

type CustomerState =
  | "arriving"
  | "waitingForSeat"
  | "walkingToSeat"
  | "waitingForTable"
  | "waitingForFood"
  | "waitingForWayOut"
  | "walkingToDoor"
  | "walkingOutOfDoor"
  | "gone";

/** The states where a customer gives up if they wait too long. */
type WaitingState = "waitingForSeat" | "waitingForTable" | "waitingForFood";

export class Customer {
  readonly id: string;
  readonly person: Person;
  private readonly restaurant: Restaurant;
  private readonly popularity: Popularity;
  private readonly patience: CustomerPatience;
  private readonly pickSeat: (from: Position) => SeatChoice | undefined;
  private state: CustomerState = "arriving";
  private chosenSeatId: string | undefined;
  private secondsUntilGivingUp = 0;

  constructor(
    id: string,
    person: Person,
    restaurant: Restaurant,
    popularity: Popularity,
    patience: CustomerPatience,
    pickSeat: (from: Position) => SeatChoice | undefined,
  ) {
    this.id = id;
    this.person = person;
    this.restaurant = restaurant;
    this.popularity = popularity;
    this.patience = patience;
    this.pickSeat = pickSeat;
  }

  get isSeated(): boolean {
    return this.state === "waitingForTable" || this.state === "waitingForFood";
  }

  /** True once they've walked out of the door. */
  get isGone(): boolean {
    return this.state === "gone";
  }

  /** The seat they're sitting on or walking to. */
  get seatId(): string | undefined {
    return this.chosenSeatId;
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
      case "waitingForFood":
        this.waitOrGiveUp();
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
    const hasTable = this.chosenSeatId !== undefined && this.restaurant.hasTable(this.chosenSeatId);
    if (hasTable) {
      this.startWaiting("waitingForFood", this.patience.waitForFoodTime);
    } else {
      this.startWaiting("waitingForTable", this.patience.waitForTableTime);
    }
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
    this.popularity.lowerAfterCustomerGivesUp();
    this.chosenSeatId = undefined;
    if (!this.tryToSetPathToDoor()) {
      this.state = "waitingForWayOut";
    }
  }

  /** Returns false, and stays put, if the way is blocked. */
  private tryToSetPathToDoor(): boolean {
    const path = this.restaurant.findPath(this.person.position, this.restaurant.door.inside);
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
    this.person.setPath([this.restaurant.door.outside]);
    this.state = "walkingOutOfDoor";
  }
}
