import type { Events } from "../kernel/events";

export interface PopularityData {
  popularityMin: number;
  popularityMax: number;
  /** The loss when the people cap equals `referencePeopleCap`. A smaller cap makes it bigger. */
  popularityLossForGiveUp: number;
  referencePeopleCap: number;
  /** The most customers the restaurant can attract, when popularity is 100. */
  peopleCap: number;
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

  get peopleCap(): number {
    return this.data.peopleCap;
  }

  lowerAfterCustomerGivesUp(): void {
    const { popularityLossForGiveUp, referencePeopleCap, peopleCap } = this.data;
    const loss = (popularityLossForGiveUp * referencePeopleCap) / peopleCap;
    this.changeTo(this.currentPercent - loss);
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
