/** Like a tile, but it can be partway between two. */
export interface Position {
  column: number;
  row: number;
}

export interface PersonData {
  /** In tiles per second. */
  walkSpeed: number;
  /** Seconds between thinks. */
  thinkInterval: number;
}

/** What customers and waiters have in common: walking, and stopping to think about what to do next. */
export class Person {
  private currentPosition: Position;
  private positionBefore: Position;
  /** The places left to walk to, in order. */
  private path: Position[] = [];
  private secondsUntilThink = 0;
  private readonly data: PersonData;

  constructor(position: Position, data: PersonData) {
    this.currentPosition = position;
    this.positionBefore = position;
    this.data = data;
  }

  get position(): Readonly<Position> {
    return this.currentPosition;
  }

  /** Where they were one step ago, so the drawing can glide between the two. */
  get previousPosition(): Readonly<Position> {
    return this.positionBefore;
  }

  get isWalking(): boolean {
    return this.path.length > 0;
  }

  walkAlong(path: Position[]): void {
    this.path = [...path];
  }

  /** Walks, or waits for the next think if standing still. Returns true when it's time to think. */
  update(seconds: number): boolean {
    this.positionBefore = this.currentPosition;
    if (this.isWalking) {
      this.walk(this.data.walkSpeed * seconds);
      const hasArrived = !this.isWalking;
      return hasArrived;
    }

    this.secondsUntilThink -= seconds;
    if (this.secondsUntilThink > 0) return false;
    this.secondsUntilThink += this.data.thinkInterval;
    return true;
  }

  private walk(distance: number): void {
    let distanceLeft = distance;
    let nextStop = this.path[0];

    while (nextStop) {
      const distanceToStop = getDistance(this.currentPosition, nextStop);
      if (distanceToStop > distanceLeft) {
        this.currentPosition = moveTowards(this.currentPosition, nextStop, distanceLeft / distanceToStop);
        return;
      }
      // Any distance left over goes towards the next stop, so turning a corner doesn't slow them down.
      this.currentPosition = nextStop;
      this.path.shift();
      distanceLeft -= distanceToStop;
      nextStop = this.path[0];
    }
  }
}

function getDistance(from: Position, to: Position): number {
  return Math.hypot(to.column - from.column, to.row - from.row);
}

/** `fraction` is how much of the way to go, from 0 to 1. */
export function moveTowards(from: Position, to: Position, fraction: number): Position {
  return {
    column: from.column + (to.column - from.column) * fraction,
    row: from.row + (to.row - from.row) * fraction,
  };
}
