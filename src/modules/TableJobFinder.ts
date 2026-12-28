import { sortNearestFirst, type Position } from "../kernel/position";
import type { CustomerManager } from "./CustomerManager";
import type { PlateManager } from "./PlateManager";
import type { Furniture, Restaurant } from "./Restaurant";
import type { TableClaims } from "./TableClaims";

/** Finds the customers' tables where there's something for a waiter to do. */
export class TableJobFinder {
  private readonly restaurant: Restaurant;
  private readonly plates: PlateManager;
  private readonly customers: CustomerManager;
  private readonly tableClaims: TableClaims;

  constructor(restaurant: Restaurant, plates: PlateManager, customers: CustomerManager, tableClaims: TableClaims) {
    this.restaurant = restaurant;
    this.plates = plates;
    this.customers = customers;
    this.tableClaims = tableClaims;
  }

  /** The tables to clean and the tables to serve, nearest first. Leaves out tables that another waiter has claimed. */
  getTablesNeedingWaiter(from: Position): Furniture[] {
    const tables = this.restaurant.getFurnitureOfKind("table").filter(({ id }) => this.needsWaiter(id));
    return sortNearestFirst(tables, from);
  }

  /** Whether there's a customer with no plate. As in the original, one who's still walking to the table counts too. */
  isCustomerWithoutFoodAt(tableId: string): boolean {
    return this.customers.getCustomerAtTable(tableId) !== undefined && !this.plates.hasPlate(tableId);
  }

  private needsWaiter(tableId: string): boolean {
    if (this.tableClaims.isClaimed(tableId)) {
      return false;
    }
    return this.needsCleaning(tableId) || this.needsServing(tableId);
  }

  private needsCleaning(tableId: string): boolean {
    return this.plates.hasDirtyPlate(tableId) && !this.plates.isBeingCleaned(tableId);
  }

  /** Waiters only set off for a customer who has sat down. */
  private needsServing(tableId: string): boolean {
    const customer = this.customers.getCustomerAtTable(tableId);
    const isSeated = customer?.isSeated ?? false;
    return isSeated && !this.plates.hasPlate(tableId);
  }
}
