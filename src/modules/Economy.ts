import type { ActionResult } from "../kernel/actionResult";
import type { Events } from "../kernel/events";
import { formatNumber } from "../kernel/formatNumber";

/** Looks after the player's coins. Nothing else may change them. */
export class Economy {
  private balance: number;
  private readonly events: Events;

  constructor(startingCoins: number, events: Events) {
    this.balance = startingCoins;
    this.events = events;
  }

  get coins(): number {
    return this.balance;
  }

  /** The source says where they came from, such as "meal". */
  earn({ amount, source }: { amount: number; source: string }): void {
    this.balance += amount;
    this.events.emit("coinsEarned", { amount, source });
  }

  /** Takes the coins, or takes nothing if there aren't enough. The reason says what they're for, such as "recipe". */
  spend({ amount, reason }: { amount: number; reason: string }): ActionResult {
    // Free things aren't announced, because no coins were spent.
    if (amount === 0) {
      return { ok: true };
    }

    if (amount > this.balance) {
      const shortfall = amount - this.balance;
      return { ok: false, message: `Not enough coins. You're ${formatNumber(shortfall)} short.` };
    }

    this.balance -= amount;
    this.events.emit("coinsSpent", { amount, reason });
    return { ok: true };
  }
}
