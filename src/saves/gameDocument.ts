import { loadJson } from "../kernel/loadJson";
import type { KitchenContents } from "../modules/Kitchen";
import type { Room } from "../modules/Restaurant";

export interface GameDocument {
  restaurant: Room;
  kitchen: KitchenContents;
  economy: { coins: number };
  popularity: { percent: number };
  waiters: { count: number };
}

const STARTING_ROOM_URL = "packs/base/room.json";
const NEW_GAME_URL = "packs/base/newGame.json";

export async function loadNewGame(): Promise<GameDocument> {
  const restaurant = await loadJson<Room>(STARTING_ROOM_URL);
  const otherSections = await loadJson<Omit<GameDocument, "restaurant">>(NEW_GAME_URL);
  return { restaurant, ...otherSections };
}
