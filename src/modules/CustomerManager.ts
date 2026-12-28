import type { Events } from "../kernel/events";
import type { Position } from "../kernel/position";
import { Customer, type CustomerPatience, type SeatChoice } from "./Customer";
import { Person, type PersonData } from "./Person";
import type { Popularity } from "./Popularity";
import type { Furniture, Restaurant } from "./Restaurant";

export interface CustomerData extends CustomerPatience {
  /** Seconds between checks for whether someone new should come in. */
  arrivalCheckInterval: number;
  /** Customers keep coming until there are at least this many, however unpopular the restaurant is. */
  minCustomers: number;
}

export class CustomerManager {
  private customers: Customer[] = [];
  private readonly restaurant: Restaurant;
  private readonly popularity: Popularity;
  private readonly customerData: CustomerData;
  private readonly personData: PersonData;
  private readonly events: Events;
  private secondsUntilArrivalCheck: number;
  private arrivalCount = 0;

  constructor(
    restaurant: Restaurant,
    popularity: Popularity,
    customerData: CustomerData,
    personData: PersonData,
    events: Events,
  ) {
    this.restaurant = restaurant;
    this.popularity = popularity;
    this.customerData = customerData;
    this.personData = personData;
    this.events = events;
    this.secondsUntilArrivalCheck = customerData.arrivalCheckInterval;
  }

  get list(): readonly Customer[] {
    return this.customers;
  }

  /** Call this on every step of the game. */
  update(seconds: number): void {
    this.updateArrivals(seconds);
    for (const customer of this.customers) {
      customer.update(seconds);
    }
    this.removeCustomers(this.customers.filter((customer) => customer.isGone));
  }

  /** Clears out every customer at once. New ones arrive as usual. */
  removeAll(): void {
    this.removeCustomers(this.customers);
  }

  private removeCustomers(customersToRemove: Customer[]): void {
    this.customers = this.customers.filter((customer) => !customersToRemove.includes(customer));
    for (const { id } of customersToRemove) {
      this.events.emit("customerLeft", { customerId: id });
    }
  }

  private updateArrivals(seconds: number): void {
    this.secondsUntilArrivalCheck -= seconds;
    if (this.secondsUntilArrivalCheck > 0) {
      return;
    }
    this.secondsUntilArrivalCheck += this.customerData.arrivalCheckInterval;

    // As in the original, customers on their way out still count, and free seats make no difference.
    if (this.customers.length < this.getTargetCustomerCount()) {
      this.letCustomerIn();
    }
  }

  private getTargetCustomerCount(): number {
    const { peopleCap, percent } = this.popularity;
    const customerCountFromPopularity = Math.floor((peopleCap * percent) / 100);
    return Math.max(customerCountFromPopularity, this.customerData.minCustomers);
  }

  private letCustomerIn(): void {
    const customer = this.createCustomer();
    this.customers.push(customer);
    this.events.emit("customerArrived", { customerId: customer.id });
  }

  private createCustomer(): Customer {
    this.arrivalCount += 1;
    const id = `customer${this.arrivalCount}`;
    const { outside, inside } = this.restaurant.door;
    const person = new Person(outside, this.personData);
    person.setPath([inside]);
    return new Customer(id, person, this.restaurant, this.popularity, this.customerData, (from) =>
      this.pickSeat(from),
    );
  }

  /** Picks the best free seat they can walk to, or a random one of the best. */
  private pickSeat(from: Position): SeatChoice | undefined {
    const choices = this.getFreeSeats().map((seat) => ({
      seat,
      score: this.scoreSeat(seat),
      tieBreaker: Math.random(),
    }));
    choices.sort((a, b) => b.score - a.score || a.tieBreaker - b.tieBreaker);

    for (const { seat } of choices) {
      const path = this.restaurant.findPath(from, seat);
      if (path) {
        return { seatId: seat.id, path };
      }
    }
    return undefined;
  }

  private getFreeSeats(): Furniture[] {
    const takenSeatIds = this.customers.map(({ seatId }) => seatId);
    return this.restaurant.getFurnitureOfKind("chair").filter(({ id }) => !takenSeatIds.includes(id));
  }

  /** Customers prefer a seat with a table, because they can't be served without one. */
  private scoreSeat(seat: Furniture): number {
    return this.restaurant.hasTable(seat.id) ? 1 : 0;
  }
}
