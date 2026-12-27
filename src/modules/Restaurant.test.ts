import { expect, test } from "vitest";
import { Restaurant, type Furniture } from "./Restaurant";

const door = { column: 1, row: 1 };
const chair: Furniture = { id: "chair1", kind: "chair", column: 3, row: 1 };

// Together with the edges of the room, these leave only one way from the door to the chair:
//
//   door   plant  chair
//   .      plant  .
//   .      .      .
const plants: Furniture[] = [
  { id: "plant1", kind: "plant", column: 2, row: 1 },
  { id: "plant2", kind: "plant", column: 2, row: 2 },
];

test("people walk around furniture to a chair and back", () => {
  const restaurant = new Restaurant({ columns: 3, rows: 3, furniture: [chair, ...plants] });

  expect(restaurant.findPath(door, chair)).toEqual([
    { column: 1, row: 2 },
    { column: 1, row: 3 },
    { column: 2, row: 3 },
    { column: 3, row: 3 },
    { column: 3, row: 2 },
    { column: 3, row: 1 },
  ]);
  expect(restaurant.findPath(chair, door)).toEqual([
    { column: 3, row: 2 },
    { column: 3, row: 3 },
    { column: 2, row: 3 },
    { column: 1, row: 3 },
    { column: 1, row: 2 },
    { column: 1, row: 1 },
  ]);
});

test("there's no path to a chair that's walled off", () => {
  const lastPlant: Furniture = { id: "plant3", kind: "plant", column: 2, row: 3 };
  const restaurant = new Restaurant({ columns: 3, rows: 3, furniture: [chair, ...plants, lastPlant] });

  expect(restaurant.findPath(door, chair)).toBeUndefined();
});
