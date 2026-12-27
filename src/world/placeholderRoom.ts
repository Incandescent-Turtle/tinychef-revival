// A made-up room to draw until rooms are loaded from a file.

export type FurnitureKind = "stove" | "servingTable" | "table" | "chair" | "plant";

export interface Furniture {
  kind: FurnitureKind;
  column: number;
  row: number;
}

export const ROOM_COLUMNS = 6;
export const ROOM_ROWS = 8;

export const ROOM_FURNITURE: Furniture[] = [
  { kind: "stove", column: 2, row: 1 },
  { kind: "stove", column: 3, row: 1 },
  { kind: "servingTable", column: 5, row: 1 },
  { kind: "servingTable", column: 6, row: 1 },
  { kind: "chair", column: 2, row: 4 },
  { kind: "table", column: 3, row: 4 },
  { kind: "chair", column: 5, row: 4 },
  { kind: "table", column: 6, row: 4 },
  { kind: "chair", column: 2, row: 7 },
  { kind: "table", column: 3, row: 7 },
  { kind: "chair", column: 5, row: 7 },
  { kind: "table", column: 6, row: 7 },
  { kind: "plant", column: 1, row: 1 },
  { kind: "plant", column: 1, row: 8 },
];
