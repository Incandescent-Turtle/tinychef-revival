import { findShortestPath } from "../kernel/findShortestPath";
import type { Position, Tile } from "../kernel/position";

export interface Room {
  columns: number;
  rows: number;
  door: Door;
  furniture: Furniture[];
}

/** Where people stand just outside and just inside the door. */
export interface Door {
  outside: Position;
  inside: Tile;
}

export interface Furniture {
  /** Unique in the room, such as "stove1". */
  id: string;
  kind: FurnitureKind;
  column: number;
  row: number;
  /** Which way it faces, defaulting to 0 */
  angle?: Angle;
}

export type FurnitureKind = "stove" | "servingTable" | "table" | "chair" | "plant";

/** degrees. 0 faces the next column, and 90 faces the next row */
export type Angle = 0 | 90 | 180 | 270;

/** Which neighbouring tile is in front of something, for each way it can face. Add this to its own column and row. */
const STEP_FORWARD: Record<Angle, { column: number; row: number }> = {
  0: { column: 1, row: 0 },
  90: { column: 0, row: 1 },
  180: { column: -1, row: 0 },
  270: { column: 0, row: -1 },
};

export class Restaurant {
  readonly columns: number;
  readonly rows: number;
  readonly door: Readonly<Door>;
  private readonly items: Furniture[];
  private readonly tableIds: Record<string, string>;

  constructor(room: Room) {
    this.columns = room.columns;
    this.rows = room.rows;
    this.door = room.door;
    this.items = room.furniture;
    this.tableIds = this.pairChairsWithTables();
  }

  get furniture(): readonly Readonly<Furniture>[] {
    return this.items;
  }

  /** The id of each chair's table, by chair id. A chair that isn't listed has no table. */
  get tableIdByChairId(): Readonly<Record<string, string>> {
    return this.tableIds;
  }

  getFurnitureOfKind(kind: FurnitureKind): Readonly<Furniture>[] {
    return this.items.filter((item) => item.kind === kind);
  }

  /** The way around the furniture, or undefined if it's blocked. `to` can have furniture on it, such as a chair to sit on. */
  findPath(from: Tile, to: Tile): Tile[] | undefined {
    return findShortestPath(from, to, (tile) => this.isWalkable(tile));
  }

  private isWalkable({ column, row }: Tile): boolean {
    const isInsideRoom = column >= 1 && column <= this.columns && row >= 1 && row <= this.rows;
    const hasFurniture = this.items.some((item) => item.column === column && item.row === row);
    return isInsideRoom && !hasFurniture;
  }

  /** Gives each chair the table it faces. A table only takes one chair, so the first chair in the list gets it. */
  private pairChairsWithTables(): Record<string, string> {
    const tableIdByChairId: Record<string, string> = {};
    const takenTableIds = new Set<string>();

    for (const chair of this.getFurnitureOfKind("chair")) {
      const table = this.findTableInFrontOf(chair);
      if (table && !takenTableIds.has(table.id)) {
        tableIdByChairId[chair.id] = table.id;
        takenTableIds.add(table.id);
      }
    }
    return tableIdByChairId;
  }

  private findTableInFrontOf(chair: Furniture): Furniture | undefined {
    const step = STEP_FORWARD[chair.angle ?? 0];
    const column = chair.column + step.column;
    const row = chair.row + step.row;
    return this.getFurnitureOfKind("table").find((table) => table.column === column && table.row === row);
  }
}
