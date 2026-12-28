import type { Person, Position } from "./Person";

/** A chair to sit on, and the way there. */
export interface Seat {
  chairId: string;
  path: Position[];
}

type CustomerState = "lookingForSeat" | "walkingToSeat" | "seated";

export class Customer {
  readonly id: string;
  private readonly person: Person;
  private readonly pickSeat: (from: Position) => Seat | undefined;
  private state: CustomerState = "lookingForSeat";
  private seat: Seat | undefined;

  constructor(id: string, person: Person, pickSeat: (from: Position) => Seat | undefined) {
    this.id = id;
    this.person = person;
    this.pickSeat = pickSeat;
  }

  get position(): Readonly<Position> {
    return this.person.position;
  }

  get previousPosition(): Readonly<Position> {
    return this.person.previousPosition;
  }

  get isSeated(): boolean {
    return this.state === "seated";
  }

  /** The chair they're sitting on or walking to. */
  get chairId(): string | undefined {
    return this.seat?.chairId;
  }

  update(seconds: number): void {
    const shouldThink = this.person.update(seconds);
    if (shouldThink) this.think();
  }

  private think(): void {
    switch (this.state) {
      case "lookingForSeat":
        this.goToSeat();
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
  private goToSeat(): void {
    this.seat = this.pickSeat(this.position);
    if (!this.seat) return;
    this.person.walkAlong(this.seat.path);
    this.state = "walkingToSeat";
  }
}
