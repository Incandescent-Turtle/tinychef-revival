import type { Events } from "../kernel/events";

export interface Recipe {
  id: string;
  name: string;
  /** In seconds. */
  cookTime: number;
  /** Coins to start cooking. */
  cookCost: number;
  servings: number;
  /** Coins a customer pays for one serving. */
  servingPrice: number;
}

export interface DishOnStove {
  recipeId: string;
  /** When it's done, in milliseconds, like `Date.now()`. */
  finishAt: number;
  isReady: boolean;
}

export type StartCookingResult = { ok: true } | { ok: false; message: string };

/** One restaurant's kitchen: looks after what's on each stove. */
export class Kitchen {
  /** The dish on each stove, by stove id. A stove that isn't listed is empty. */
  readonly dishesByStove: Record<string, DishOnStove> = {};

  private readonly recipes: Recipe[];
  private readonly events: Events;

  constructor(recipes: Recipe[], events: Events) {
    this.recipes = recipes;
    this.events = events;
  }

  getRecipe(recipeId: string): Recipe {
    const recipe = this.recipes.find(({ id }) => id === recipeId);
    if (!recipe) throw new Error(`There's no recipe with the id "${recipeId}"`);
    return recipe;
  }

  startCooking({ stoveId, recipeId, now }: { stoveId: string; recipeId: string; now: number }): StartCookingResult {
    if (this.dishesByStove[stoveId]) return { ok: false, message: "This stove is already in use" };

    const finishAt = now + this.getRecipe(recipeId).cookTime * 1000;
    this.dishesByStove[stoveId] = { recipeId, finishAt, isReady: false };
    this.events.emit("cookStarted", { stoveId, recipeId, finishAt });
    return { ok: true };
  }

  /** Marks every dish whose time is up as ready. Call this regularly. */
  finishReadyDishes(now: number): void {
    for (const [stoveId, dish] of Object.entries(this.dishesByStove)) {
      const justFinished = !dish.isReady && now >= dish.finishAt;
      if (justFinished) {
        dish.isReady = true;
        this.events.emit("cookFinished", { stoveId, recipeId: dish.recipeId });
      }
    }
  }
}
