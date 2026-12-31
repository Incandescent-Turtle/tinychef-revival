const STEPS_PER_SECOND = 10;
export const SECONDS_PER_STEP = 1 / STEPS_PER_SECOND;

export interface TimeData {
  /** How long the game keeps running after the player hides it, in seconds. */
  secondsUntilAway: number;
}

/** Runs the game in steps of the same length, however often the browser lets it. `now` is always `Date.now()`. */
export class Clock {
  private readonly runStep: () => void;
  private readonly onReturnFromAway: () => void;
  private readonly secondsUntilAway: number;
  private lastUpdate = 0;
  /** Undefined while the player is here. */
  private leftAt: number | undefined;
  private isStopped = false;
  /** Time that has passed but isn't enough for a whole step yet. */
  private leftoverSeconds = 0;

  /** `onReturnFromAway` is called when the player comes back after being away. No more steps run after that, so it has to load the game again. */
  constructor(
    { runStep, onReturnFromAway }: { runStep: () => void; onReturnFromAway: () => void },
    { secondsUntilAway }: TimeData,
  ) {
    this.runStep = runStep;
    this.onReturnFromAway = onReturnFromAway;
    this.secondsUntilAway = secondsUntilAway;
  }

  /** Call this once everything has loaded, so the loading time doesn't count. */
  setStartTime(now: number): void {
    this.lastUpdate = now;
  }

  /** Call this when the game is hidden, such as when the player switches tabs. */
  playerLeft(now: number): void {
    this.leftAt = now;
  }

  playerReturned(now: number): void {
    if (this.isAway(now)) {
      this.stop();
    }
    this.leftAt = undefined;
  }

  /** Runs the steps that are due, or none if the player is away. Call this regularly. */
  update(now: number): void {
    const secondsPassed = getSecondsBetween(this.lastUpdate, now);
    this.lastUpdate = now;
    if (this.isStopped || this.isAway(now)) {
      return;
    }

    // The computer can go to sleep with the game open, so nobody left but a lot of time has passed.
    if (secondsPassed > this.secondsUntilAway) {
      this.stop();
      return;
    }

    // Browsers slow timers down in hidden tabs, so several steps can be due at once.
    this.leftoverSeconds += secondsPassed;
    while (this.leftoverSeconds >= SECONDS_PER_STEP) {
      this.runStep();
      this.leftoverSeconds -= SECONDS_PER_STEP;
    }
  }

  private stop(): void {
    this.isStopped = true;
    this.onReturnFromAway();
  }

  /** Whether the player has been gone too long to keep the game running. */
  private isAway(now: number): boolean {
    return this.leftAt !== undefined && getSecondsBetween(this.leftAt, now) > this.secondsUntilAway;
  }

  /**
   * How much of the time between two steps has passed, from 0 (a step just ran) to 1 (the next is due).
   * Rendering happens more often than ticks, so this allows interpolation of movement
   */
  getFractionOfStep(now: number): number {
    const secondsSinceStep = this.leftoverSeconds + getSecondsBetween(this.lastUpdate, now);
    return Math.min(secondsSinceStep / SECONDS_PER_STEP, 1);
  }
}

/** Never less than 0, even if the player sets their computer's clock back. */
function getSecondsBetween(start: number, end: number): number {
  return Math.max(0, (end - start) / 1000);
}
