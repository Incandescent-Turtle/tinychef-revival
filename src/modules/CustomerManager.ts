import type { Events } from "../kernel/events";
import type { Position } from "../kernel/position";
import { Customer, type SeatChoice } from "./Customer";
import { Person, type PersonData } from "./Person";
import type { Furniture, Restaurant } from "./Restaurant";

export interface CustomerData {
  /** Seconds between checks for whether someone new should come in. */
  arrivalInterval: number;
  /** Customers keep coming until there are this many. */
  minCustomers: number;
}

export class CustomerManager {
  private customers: Customer[] = [];
  private readonly restaurant: Restaurant;
  private readonly customerData: CustomerData;
  private readonly personData: PersonData;
  private readonly events: Events;
  private secondsUntilArrival: number;
  private arrivals = 0;

  constructor(
    restaurant: Restaurant,
    customerData: CustomerData,
    personData: PersonData,
    events: Events,
  ) {
    this.restaurant = restaurant;
    this.customerData = customerData;
    this.personData = personData;
    this.events = events;
    this.secondsUntilArrival = customerData.arrivalInterval;
  }

  get list(): readonly Customer[] {
    return this.customers;
  }

  /** Call this on every step of the game. */
  update(seconds: number): void {
    this.letCustomersIn(seconds);
    for (const customer of this.customers) {
      customer.update(seconds);
    }
  }

  /** Clears out every customer at once. New ones arrive as usual. */
  removeAll(): void {
    const leavingCustomers = this.customers;
    this.customers = [];
    for (const { id } of leavingCustomers) {
      this.events.emit("customerLeft", { customerId: id });
    }
  }

  private letCustomersIn(seconds: number): void {
    this.secondsUntilArrival -= seconds;
    if (this.secondsUntilArrival > 0) {
      return;
    }
    this.secondsUntilArrival += this.customerData.arrivalInterval;

    if (this.customers.length < this.customerData.minCustomers) {
      const customer = this.createCustomer();
      this.customers.push(customer);
      this.events.emit("customerArrived", { customerId: customer.id });
    }
  }

  private createCustomer(): Customer {
    this.arrivals += 1;
    const { outside, inside } = this.restaurant.door;
    const person = new Person(outside, this.personData);
    person.walkAlong([inside]);
    return new Customer(`customer${this.arrivals}`, person, (from) => this.pickSeat(from));
  }

  /** Picks the best free chair they can walk to, or a random one of the best. */
  private pickSeat(from: Position): SeatChoice | undefined {
    const choices = this.getFreeChairs().map((chair) => ({
      chair,
      score: this.scoreChair(chair),
      tieBreaker: Math.random(),
    }));
    choices.sort((a, b) => b.score - a.score || a.tieBreaker - b.tieBreaker);

    for (const { chair } of choices) {
      const path = this.restaurant.findPath(from, chair);
      if (path) {
        return { chairId: chair.id, path };
      }
    }
    return undefined;
  }

  private getFreeChairs(): Furniture[] {
    const takenChairIds = this.customers.map(({ chairId }) => chairId);
    return this.restaurant.getFurnitureOfKind("chair").filter(({ id }) => !takenChairIds.includes(id));
  }

  /** Customers prefer a chair with a table, because they can't be served without one. */
  private scoreChair(chair: Furniture): number {
    const hasTable = this.restaurant.tableIdByChairId[chair.id] !== undefined;
    return hasTable ? 1 : 0;
  }
}
