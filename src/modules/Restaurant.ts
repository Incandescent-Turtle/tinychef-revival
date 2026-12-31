import { findShortestPath } from "../kernel/findShortestPath";
import { sortNearestFirst, type Position, type Tile } from "../kernel/position";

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
  /** Which way it faces. */
  angle: Angle;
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
  /** The id of each seat's table, by seat id. A seat that isn't listed has no table. Each chair is one seat, with the same id. */
  readonly tableIdBySeatId: Readonly<Record<string, string>>;

  constructor(room: Room) {
    this.columns = room.columns;
    this.rows = room.rows;
    this.door = room.door;
    this.items = room.furniture;
    this.tableIdBySeatId = this.pairSeatsWithTables();
  }

  get room(): Room {
    return { columns: this.columns, rows: this.rows, door: this.door, furniture: this.items };
  }

  get furniture(): readonly Readonly<Furniture>[] {
    return this.items;
  }

  getFurnitureOfKind(kind: FurnitureKind): Readonly<Furniture>[] {
    return this.items.filter((item) => item.kind === kind);
  }

  getFurnitureById(id: string): Readonly<Furniture> {
    const item = this.items.find((furniture) => furniture.id === id);
    if (!item) {
      throw new Error(`There's no furniture with the id "${id}"`);
    }
    return item;
  }

  getSeatAtTable(tableId: string): Readonly<Furniture> | undefined {
    return this.getFurnitureOfKind("chair").find((chair) => this.tableIdBySeatId[chair.id] === tableId);
  }

  /** The way around the furniture, or undefined if it's blocked. `to` can have furniture on it, such as a chair to sit on. */
  findPath(from: Tile, to: Tile): Tile[] | undefined {
    return findShortestPath(from, to, (tile) => this.isWalkable(tile));
  }

  /** Like `findPath`, but stops on the tile just before `to`. */
  findPathBeside(from: Tile, to: Tile): Tile[] | undefined {
    const path = this.findPath(from, to);
    return path?.slice(0, -1);
  }

  /** Tries whichever is nearer first. Some tables can only be reached from beside their seat. */
  findPathBesideTableOrSeat(from: Tile, table: Furniture): Tile[] | undefined {
    const seat = this.getSeatAtTable(table.id);
    const places = seat ? [table, seat] : [table];
    for (const place of sortNearestFirst(places, from)) {
      const path = this.findPathBeside(from, place);
      if (path) {
        return path;
      }
    }
    return undefined;
  }

  /** It can be any tile in the room, even one with furniture on it. */
  pickRandomTile(): Tile {
    return {
      column: 1 + Math.floor(Math.random() * this.columns),
      row: 1 + Math.floor(Math.random() * this.rows),
    };
  }

  /** Includes the tiles diagonally next to it. */
  getWalkableTilesAround(item: Furniture): Tile[] {
    const walkableTiles: Tile[] = [];
    for (let column = item.column - 1; column <= item.column + 1; column += 1) {
      for (let row = item.row - 1; row <= item.row + 1; row += 1) {
        if (this.isWalkable({ column, row })) {
          walkableTiles.push({ column, row });
        }
      }
    }
    return walkableTiles;
  }

  private isWalkable({ column, row }: Tile): boolean {
    const isInsideRoom = column >= 1 && column <= this.columns && row >= 1 && row <= this.rows;
    const hasFurniture = this.items.some((item) => item.column === column && item.row === row);
    return isInsideRoom && !hasFurniture;
  }

  /** Gives each chair the table it faces. A table only takes one chair, so the first chair in the list gets it. */
  private pairSeatsWithTables(): Record<string, string> {
    const tableIdBySeatId: Record<string, string> = {};
    const takenTableIds = new Set<string>();

    for (const chair of this.getFurnitureOfKind("chair")) {
      const table = this.findTableInFrontOf(chair);
      if (table && !takenTableIds.has(table.id)) {
        tableIdBySeatId[chair.id] = table.id;
        takenTableIds.add(table.id);
      }
    }
    return tableIdBySeatId;
  }

  private findTableInFrontOf(chair: Furniture): Furniture | undefined {
    const step = STEP_FORWARD[chair.angle];
    const column = chair.column + step.column;
    const row = chair.row + step.row;
    return this.getFurnitureOfKind("table").find((table) => table.column === column && table.row === row);
  }
}
