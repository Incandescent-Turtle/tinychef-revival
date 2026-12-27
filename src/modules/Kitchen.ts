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

export interface FoodOnServingTable {
  recipeId: string;
  servings: number;
}

/** Whether the kitchen did what was asked. If not, the message tells the player why. */
export type KitchenResult = { ok: true } | { ok: false; message: string };

/** One restaurant's kitchen: looks after what's on each stove and serving table. */
export class Kitchen {
  /** The dish on each stove, by stove id. A stove that isn't listed is empty. */
  readonly dishesByStove: Record<string, DishOnStove> = {};
  /** The food on each serving table, by serving table id. One that isn't listed is empty. */
  readonly foodByServingTable: Record<string, FoodOnServingTable> = {};

  private readonly recipes: Recipe[];
  private readonly servingTableIds: string[];
  private readonly events: Events;

  constructor(recipes: Recipe[], servingTableIds: string[], events: Events) {
    this.recipes = recipes;
    this.servingTableIds = servingTableIds;
    this.events = events;
  }

  getRecipe(recipeId: string): Recipe {
    const recipe = this.recipes.find(({ id }) => id === recipeId);
    if (!recipe) throw new Error(`There's no recipe with the id "${recipeId}"`);
    return recipe;
  }

  startCooking({ stoveId, recipeId, now }: { stoveId: string; recipeId: string; now: number }): KitchenResult {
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

  /** Moves a finished dish from its stove to a serving table. */
  serveDish(stoveId: string): KitchenResult {
    const dish = this.dishesByStove[stoveId];
    if (!dish?.isReady) return { ok: false, message: "There's nothing ready on this stove" };

    const { recipeId } = dish;
    const servingTableId = this.findServingTableFor(recipeId);
    if (!servingTableId) return { ok: false, message: "All your serving tables are full" };

    const { servings } = this.getRecipe(recipeId);
    const servingsAlreadyThere = this.foodByServingTable[servingTableId]?.servings ?? 0;
    this.foodByServingTable[servingTableId] = { recipeId, servings: servingsAlreadyThere + servings };
    delete this.dishesByStove[stoveId];
    this.events.emit("dishServed", { recipeId, servings, servingTableId });
    return { ok: true };
  }

  /** Finds a serving table that already has this food, or else an empty one. */
  private findServingTableFor(recipeId: string): string | undefined {
    const tableWithSameFood = this.servingTableIds.find((id) => this.foodByServingTable[id]?.recipeId === recipeId);
    const emptyTable = this.servingTableIds.find((id) => !this.foodByServingTable[id]);
    return tableWithSameFood ?? emptyTable;
  }
}
