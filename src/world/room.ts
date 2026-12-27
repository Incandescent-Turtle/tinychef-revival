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

export async function loadRoom(url: string): Promise<Room> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Couldn't load the room from ${url} (${response.status})`);
  return response.json();
}
