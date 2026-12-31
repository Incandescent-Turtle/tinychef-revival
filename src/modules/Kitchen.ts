import type { ActionResult } from "../kernel/actionResult";
import type { Events } from "../kernel/events";
import type { Economy } from "./Economy";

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

/** What's in the kitchen, as it's saved. */
export interface KitchenContents {
  /** By stove id. A stove that isn't listed is empty. */
  dishes: Record<string, DishOnStove>;
  /** By serving table id. One that isn't listed is empty. */
  food: Record<string, FoodOnServingTable>;
}

/** One restaurant's kitchen: looks after what's on each stove and serving table. */
export class Kitchen {
  private readonly dishes: Record<string, DishOnStove>;
  private readonly food: Record<string, FoodOnServingTable>;
  private readonly recipes: Recipe[];
  private readonly servingTableIds: string[];
  private readonly economy: Economy;
  private readonly events: Events;

  constructor(
    startingContents: KitchenContents,
    recipes: Recipe[],
    servingTableIds: string[],
    economy: Economy,
    events: Events,
  ) {
    this.dishes = startingContents.dishes;
    this.food = startingContents.food;
    this.recipes = recipes;
    this.servingTableIds = servingTableIds;
    this.economy = economy;
    this.events = events;
  }

  get contents(): KitchenContents {
    return { dishes: this.dishes, food: this.food };
  }

  /** The dish on each stove, by stove id. A stove that isn't listed is empty. */
  get dishesByStoveId(): Readonly<Record<string, Readonly<DishOnStove>>> {
    return this.dishes;
  }

  /** The food on each serving table, by serving table id. One that isn't listed is empty. */
  get foodByServingTableId(): Readonly<Record<string, Readonly<FoodOnServingTable>>> {
    return this.food;
  }

  getRecipe(recipeId: string): Recipe {
    const recipe = this.recipes.find(({ id }) => id === recipeId);
    if (!recipe) {
      throw new Error(`There's no recipe with the id "${recipeId}"`);
    }
    return recipe;
  }

  /** Pays for a dish and puts it on an empty stove. */
  startCooking({ stoveId, recipeId, now }: { stoveId: string; recipeId: string; now: number }): ActionResult {
    if (this.dishes[stoveId]) {
      return { ok: false, message: "This stove is already in use" };
    }

    const { cookCost, cookTime } = this.getRecipe(recipeId);
    const payment = this.economy.spend({ amount: cookCost, reason: "recipe" });
    if (!payment.ok) {
      return payment;
    }

    const finishAt = now + cookTime * 1000;
    this.dishes[stoveId] = { recipeId, finishAt, isReady: false };
    this.events.emit("cookStarted", { stoveId, recipeId, finishAt });
    return { ok: true };
  }

  /** Marks every dish whose time is up as ready. Call this regularly. */
  markFinishedDishesReady(now: number): void {
    for (const [stoveId, dish] of Object.entries(this.dishes)) {
      const justFinished = !dish.isReady && now >= dish.finishAt;
      if (justFinished) {
        dish.isReady = true;
        this.events.emit("cookFinished", { stoveId, recipeId: dish.recipeId });
      }
    }
  }

  /** Moves a finished dish from its stove to a serving table. */
  putDishOnServingTable({ stoveId }: { stoveId: string }): ActionResult {
    const dish = this.dishes[stoveId];
    if (!dish?.isReady) {
      return { ok: false, message: "There's nothing ready on this stove" };
    }

    const { recipeId } = dish;
    const servingTableId = this.findServingTableIdFor(recipeId);
    if (!servingTableId) {
      return { ok: false, message: "All your serving tables are full" };
    }

    const { servings } = this.getRecipe(recipeId);
    const servingsAlreadyThere = this.food[servingTableId]?.servings ?? 0;
    this.food[servingTableId] = { recipeId, servings: servingsAlreadyThere + servings };
    delete this.dishes[stoveId];
    this.events.emit("dishPutOnServingTable", { recipeId, servingsAdded: servings, servingTableId });
    return { ok: true };
  }

  /** Takes one serving from a serving table, and returns the id of its recipe. Returns undefined if there's no food there. */
  takeServing(servingTableId: string): string | undefined {
    const food = this.food[servingTableId];
    if (!food) {
      return undefined;
    }

    food.servings -= 1;
    if (food.servings === 0) {
      delete this.food[servingTableId];
    }
    this.events.emit("servingTaken", { recipeId: food.recipeId, servingsLeft: food.servings, servingTableId });
    return food.recipeId;
  }

  /** Finds a serving table that already has this food, or else an empty one. */
  private findServingTableIdFor(recipeId: string): string | undefined {
    const tableWithSameFood = this.servingTableIds.find((id) => this.food[id]?.recipeId === recipeId);
    const emptyTable = this.servingTableIds.find((id) => !this.food[id]);
    return tableWithSameFood ?? emptyTable;
  }
}
