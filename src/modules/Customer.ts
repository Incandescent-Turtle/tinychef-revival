import type { Position } from "../kernel/position";
import type { Person } from "./Person";

/** The chair a customer chose, and the way there. */
export interface SeatChoice {
  chairId: string;
  path: Position[];
}

type CustomerState = "lookingForSeat" | "walkingToSeat" | "seated";

export class Customer {
  readonly id: string;
  readonly person: Person;
  private readonly pickSeat: (from: Position) => SeatChoice | undefined;
  private state: CustomerState = "lookingForSeat";
  private chosenChairId: string | undefined;

  constructor(id: string, person: Person, pickSeat: (from: Position) => SeatChoice | undefined) {
    this.id = id;
    this.person = person;
    this.pickSeat = pickSeat;
  }

  get isSeated(): boolean {
    return this.state === "seated";
  }

  /** The chair they're sitting on or walking to. */
  get chairId(): string | undefined {
    return this.chosenChairId;
  }

  update(seconds: number): void {
    this.person.update(seconds);
    if (this.person.isReadyToThink) {
      this.think();
    }
  }

  private think(): void {
    switch (this.state) {
      case "lookingForSeat":
        this.lookForSeat();
        break;
      case "walkingToSeat":
        // People don't think while walking, so they've arrived.
        this.state = "seated";
        break;
      case "seated":
        break;
    }
  }

  /** If there's no seat, they stay where they are and look again at their next think. */
  private lookForSeat(): void {
    const seat = this.pickSeat(this.person.position);
    if (!seat) {
      return;
    }
    this.chosenChairId = seat.chairId;
    this.person.walkAlong(seat.path);
    this.state = "walkingToSeat";
  }
}
