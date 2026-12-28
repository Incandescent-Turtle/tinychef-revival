import { expect, test } from "vitest";
import { SECONDS_PER_STEP } from "../kernel/Clock";
import { Events } from "../kernel/events";
import { CustomerManager, type CustomerData } from "./CustomerManager";
import type { PersonData } from "./Person";
import { Restaurant, type Furniture, type Room } from "./Restaurant";

const chair: Furniture = { id: "chair1", kind: "chair", column: 3, row: 2, angle: 0 };
const table: Furniture = { id: "table1", kind: "table", column: 4, row: 2 };
const emptyRoom: Room = {
  columns: 4,
  rows: 3,
  door: { outside: { column: 0, row: 1 }, inside: { column: 1, row: 1 } },
  furniture: [],
};
const customerData: CustomerData = {
  arrivalCheckInterval: 1,
  minCustomers: 2,
  waitForSeatTime: 5,
  waitForTableTime: 10,
  waitForFoodTime: 20,
};
const personData: PersonData = { walkSpeed: 1.7, thinkInterval: 1 };

test("customers who wait too long leave, and someone else takes the seat", () => {
  const events = new Events();
  const restaurant = new Restaurant({ ...emptyRoom, furniture: [chair, table] });
  const customers = new CustomerManager(restaurant, customerData, personData, events);
  const idsOfCustomersWhoLeft: string[] = [];
  events.on("customerLeft", ({ customerId }) => idsOfCustomersWhoLeft.push(customerId));

  // The first customer takes the only seat, so the second gives up at the door.
  runFor(customers, 15);
  expect(getSeatedCustomerId(customers)).toBe("customer1");
  expect(idsOfCustomersWhoLeft).toEqual(["customer2"]);

  // The first customer sat down after about 3 seconds, and nobody brings them any food for 20.
  runFor(customers, 8);
  expect(getSeatedCustomerId(customers)).toBe("customer1");
  runFor(customers, 1);
  expect(getSeatedCustomerId(customers)).not.toBe("customer1");

  runFor(customers, 11);
  expect(idsOfCustomersWhoLeft).toContain("customer1");
  expect(getSeatedCustomerId(customers)).toBeDefined();
});

test("customers give up sooner at a seat with no table", () => {
  const restaurant = new Restaurant({ ...emptyRoom, furniture: [chair] });
  const customers = new CustomerManager(restaurant, customerData, personData, new Events());

  // They sit down after about 3 seconds, and wait 10 for a table.
  runFor(customers, 13);
  expect(getSeatedCustomerId(customers)).toBe("customer1");
  runFor(customers, 1);
  expect(getSeatedCustomerId(customers)).not.toBe("customer1");
});

function runFor(customers: CustomerManager, seconds: number): void {
  const steps = Math.round(seconds / SECONDS_PER_STEP);
  for (let step = 0; step < steps; step += 1) {
    customers.update(SECONDS_PER_STEP);
  }
}

function getSeatedCustomerId(customers: CustomerManager): string | undefined {
  return customers.list.find((customer) => customer.isSeated)?.id;
}
