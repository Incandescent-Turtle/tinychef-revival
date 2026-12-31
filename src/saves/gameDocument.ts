import { loadJson } from "../kernel/loadJson";
import type { KitchenContents } from "../modules/Kitchen";
import type { Room } from "../modules/Restaurant";

/** Raise this when older versions of the game couldn't read the document any more. */
export const DOCUMENT_VERSION = 1;

export interface GameDocument {
  version: number;
  saveId: string;
  name: string;
  /** When the game last ran, in milliseconds, like `Date.now()`. */
  lastSeenAt: number;
  restaurant: Room;
  kitchen: KitchenContents;
  economy: { coins: number };
  popularity: { percent: number };
  waiters: { count: number };
}

type NewGameSections = Omit<GameDocument, "version" | "saveId" | "lastSeenAt" | "restaurant">;

const STARTING_ROOM_URL = "packs/base/room.json";
const NEW_GAME_URL = "packs/base/newGame.json";

export async function loadNewGame(): Promise<GameDocument> {
  const restaurant = await loadJson<Room>(STARTING_ROOM_URL);
  const otherSections = await loadJson<NewGameSections>(NEW_GAME_URL);
  const now = Date.now();
  return {
    version: DOCUMENT_VERSION,
    saveId: String(now),
    lastSeenAt: now,
    restaurant,
    ...otherSections,
  };
}
