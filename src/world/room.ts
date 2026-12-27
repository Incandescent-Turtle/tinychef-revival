export interface Room {
  columns: number;
  rows: number;
  furniture: Furniture[];
}

export interface Furniture {
  /** Unique in the room, such as "stove1". */
  id: string;
  kind: FurnitureKind;
  column: number;
  row: number;
}

export type FurnitureKind = "stove" | "servingTable" | "table" | "chair" | "plant";
