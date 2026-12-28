import { pickRandom } from "../kernel/pickRandom";
import { getDistance, sortNearestFirst, type Position } from "../kernel/position";
import type { Kitchen } from "./Kitchen";
import type { Furniture, Restaurant } from "./Restaurant";

export interface ServingTablePickerData {
  /** Waiters pick a random serving table, unless it's at least this many times as far away as the nearest one. */
  servingTableDistanceLimit: number;
}

/** Decides which serving table a waiter should fetch food from. */
export class ServingTablePicker {
  private readonly restaurant: Restaurant;
  private readonly kitchen: Kitchen;
  private readonly data: ServingTablePickerData;

  constructor(restaurant: Restaurant, kitchen: Kitchen, data: ServingTablePickerData) {
    this.restaurant = restaurant;
    this.kitchen = kitchen;
    this.data = data;
  }

  /** The serving tables with food, in the order to try them: a random one if it's close enough, then the nearest. */
  getServingTablesToTry(from: Position): Furniture[] {
    const nearestFirst = sortNearestFirst(this.getServingTablesWithFood(), from);
    const nearest = nearestFirst[0];
    const randomOne = pickRandom(nearestFirst);
    if (!nearest || !randomOne) {
      return [];
    }

    const maxDistance = getDistance(from, nearest) * this.data.servingTableDistanceLimit;
    if (getDistance(from, randomOne) >= maxDistance) {
      return nearestFirst;
    }
    const theRest = nearestFirst.filter((servingTable) => servingTable !== randomOne);
    return [randomOne, ...theRest];
  }

  private getServingTablesWithFood(): Furniture[] {
    const servingTables = this.restaurant.getFurnitureOfKind("servingTable");
    return servingTables.filter(({ id }) => this.kitchen.foodByServingTableId[id]);
  }
}
