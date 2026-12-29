import type { Tile } from "../kernel/position";
import type { IdleSpotFinder } from "./IdleSpotFinder";
import type { Kitchen } from "./Kitchen";
import type { Person } from "./Person";
import type { PlateManager } from "./PlateManager";
import type { Furniture, Restaurant } from "./Restaurant";
import type { ServingTablePicker } from "./ServingTablePicker";
import type { TableClaims } from "./TableClaims";
import type { TableJobFinder } from "./TableJobFinder";

/** The parts of the game that waiters use. */
export interface WaiterModules {
  restaurant: Restaurant;
  kitchen: Kitchen;
  plates: PlateManager;
  tableClaims: TableClaims;
}

interface CleaningJob {
  step: "cleaning";
  tableId: string;
  secondsLeft: number;
}

/** What a waiter is doing, and the customers' table they're doing it for. */
type Job =
  | { step: "walkingToDirtyTable"; tableId: string }
  | CleaningJob
  | { step: "walkingToServingTable"; tableId: string; servingTableId: string }
  | { step: "walkingToCustomer"; tableId: string };

export class Waiter {
  readonly id: string;
  readonly person: Person;
  private readonly modules: WaiterModules;
  private readonly tableJobFinder: TableJobFinder;
  private readonly servingTablePicker: ServingTablePicker;
  private readonly idleSpotFinder: IdleSpotFinder;
  private job: Job | undefined;
  /** The recipe of the food in their hands. They keep it if they can't deliver it, for the next hungry customer. */
  private carriedRecipeId: string | undefined;

  constructor(
    id: string,
    person: Person,
    modules: WaiterModules,
    tableJobFinder: TableJobFinder,
    servingTablePicker: ServingTablePicker,
    idleSpotFinder: IdleSpotFinder,
  ) {
    this.id = id;
    this.person = person;
    this.modules = modules;
    this.tableJobFinder = tableJobFinder;
    this.servingTablePicker = servingTablePicker;
    this.idleSpotFinder = idleSpotFinder;
  }

  get isCarryingFood(): boolean {
    return this.carriedRecipeId !== undefined;
  }

  get isCleaning(): boolean {
    return this.job?.step === "cleaning";
  }

  update(seconds: number): void {
    this.person.update(seconds);
    if (this.person.isReadyToThink) {
      this.think();
    }
  }

  /** People don't think while walking, so a waiter who thinks in a walking step has arrived. */
  private think(): void {
    const { job } = this;
    if (!job) {
      this.lookForNextJob();
      return;
    }

    switch (job.step) {
      case "walkingToDirtyTable":
        this.startCleaning(job.tableId);
        break;
      case "cleaning":
        this.continueCleaning(job);
        break;
      case "walkingToServingTable":
        this.takeFood(job.tableId, job.servingTableId);
        break;
      case "walkingToCustomer":
        this.putDownFood(job.tableId);
        break;
    }
  }

  // Choosing a job

  /** Drops the job they have, and takes one at the nearest table that needs a waiter, whether that's serving or cleaning. */
  private lookForNextJob(): void {
    this.dropJob();
    for (const table of this.tableJobFinder.getTablesNeedingWaiter(this.person.position)) {
      if (this.tryToTakeJobAt(table)) {
        return;
      }
    }
    this.waitForJob();
  }

  /** Returns false if they can't do it, such as when there's no food or the way is blocked. */
  private tryToTakeJobAt(table: Furniture): boolean {
    if (this.modules.plates.hasDirtyPlate(table.id)) {
      return this.tryToSetPathToDirtyTable(table);
    }
    if (this.carriedRecipeId) {
      return this.tryToSetPathToCustomer(table);
    }
    return this.tryToSetPathToServingTable(table.id);
  }

  private takeJob(job: Job, path: Tile[]): void {
    this.job = job;
    this.person.setPath(path);
    // As in the original, the table isn't claimed yet while they fetch food, so two waiters can fetch for the same customer.
    if (job.step !== "walkingToServingTable") {
      this.modules.tableClaims.claim(job.tableId, this.id);
    }
  }

  private dropJob(): void {
    if (this.job) {
      this.modules.tableClaims.release(this.job.tableId, this.id);
      this.job = undefined;
    }
  }

  private waitForJob(): void {
    if (this.idleSpotFinder.canStayInPlace(this.person)) {
      return;
    }

    const path = this.idleSpotFinder.findPathForIdleWaiter(this.person);
    if (path) {
      this.person.setPath(path);
    }
  }

  // Cleaning

  private tryToSetPathToDirtyTable(table: Furniture): boolean {
    const path = this.modules.restaurant.findPathBesideTableOrSeat(this.person.position, table);
    if (!path) {
      return false;
    }
    this.takeJob({ step: "walkingToDirtyTable", tableId: table.id }, path);
    return true;
  }

  cancelWalkToDirtyTable(tableId: string): void {
    if (this.job?.step === "walkingToDirtyTable" && this.job.tableId === tableId) {
      this.dropJob();
      this.person.stopAtNextTile();
    }
  }

  private startCleaning(tableId: string): void {
    const { plates } = this.modules;
    if (plates.startCleaning(tableId)) {
      this.job = { step: "cleaning", tableId, secondsLeft: plates.cleaningTime };
    } else {
      this.lookForNextJob();
    }
  }

  /** As in the original, they count for themselves, so they can leave a moment before the plate is gone. */
  private continueCleaning(job: CleaningJob): void {
    job.secondsLeft -= this.person.thinkInterval;
    if (job.secondsLeft <= 0) {
      this.lookForNextJob();
    }
  }

  // Serving

  private tryToSetPathToServingTable(customerTableId: string): boolean {
    for (const servingTable of this.servingTablePicker.getServingTablesToTry(this.person.position)) {
      const path = this.modules.restaurant.findPathBeside(this.person.position, servingTable);
      if (path) {
        this.takeJob(
          { step: "walkingToServingTable", tableId: customerTableId, servingTableId: servingTable.id },
          path,
        );
        return true;
      }
    }
    return false;
  }

  private takeFood(customerTableId: string, servingTableId: string): void {
    const { restaurant, kitchen, tableClaims } = this.modules;
    const isStillNeeded =
      this.tableJobFinder.isCustomerWithoutFoodAt(customerTableId) && !tableClaims.isClaimed(customerTableId);
    if (!isStillNeeded) {
      this.lookForNextJob();
      return;
    }

    this.carriedRecipeId = kitchen.takeServing(servingTableId);
    // If someone else took the last serving, this tries another serving table.
    if (!this.tryToTakeJobAt(restaurant.getFurnitureById(customerTableId))) {
      this.lookForNextJob();
    }
  }

  private tryToSetPathToCustomer(table: Furniture): boolean {
    const path = this.modules.restaurant.findPathBesideTableOrSeat(this.person.position, table);
    if (!path) {
      return false;
    }
    this.takeJob({ step: "walkingToCustomer", tableId: table.id }, path);
    return true;
  }

  private putDownFood(tableId: string): void {
    if (this.carriedRecipeId && this.tableJobFinder.isCustomerWithoutFoodAt(tableId)) {
      this.modules.plates.putFoodOnTable(tableId, this.carriedRecipeId);
      this.carriedRecipeId = undefined;
    }
    this.lookForNextJob();
  }
}
