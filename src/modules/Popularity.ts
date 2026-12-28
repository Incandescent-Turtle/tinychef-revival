import type { Events } from "../kernel/events";

export interface PopularityData {
  popularityMin: number;
  popularityMax: number;
  /** Before scaling: see `scaleToCustomerCap`. */
  popularityBonusPerMeal: number;
  /** Before scaling: see `scaleToCustomerCap`. */
  popularityLossForGiveUp: number;
  referenceCustomerCap: number;
  /** The most customers the restaurant can attract, when popularity is 100. */
  customerCap: number;
}

/** Looks after how popular the restaurant is, as a percentage. Nothing else may change it. */
export class Popularity {
  private currentPercent: number;
  private readonly data: PopularityData;
  private readonly events: Events;

  constructor(startingPercent: number, data: PopularityData, events: Events) {
    this.data = data;
    this.events = events;
    this.currentPercent = this.keepInRange(startingPercent);
  }

  get percent(): number {
    return this.currentPercent;
  }

  get customerCap(): number {
    return this.data.customerCap;
  }

  raiseAfterPaidMeal(): void {
    this.changeTo(this.currentPercent + this.scaleToCustomerCap(this.data.popularityBonusPerMeal));
  }

  lowerAfterCustomerGivesUp(): void {
    this.changeTo(this.currentPercent - this.scaleToCustomerCap(this.data.popularityLossForGiveUp));
  }

  /**
   * Each customer matters more in a small restaurant. With a reference cap of 50,
   * an amount of 0.9 becomes 9 when the customer cap is 5, but only 2.5 when it's 18.
   */
  private scaleToCustomerCap(amount: number): number {
    return (amount * this.data.referenceCustomerCap) / this.data.customerCap;
  }

  private changeTo(percent: number): void {
    const from = this.currentPercent;
    const to = this.keepInRange(percent);
    // Already as low or as high as it goes, so there's no change to announce.
    if (to === from) {
      return;
    }

    this.currentPercent = to;
    this.events.emit("popularityChanged", { from, to });
  }

  private keepInRange(percent: number): number {
    return Math.min(Math.max(percent, this.data.popularityMin), this.data.popularityMax);
  }
}
