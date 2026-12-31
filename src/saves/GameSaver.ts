import type { Events } from "../kernel/events";
import type { Economy } from "../modules/Economy";
import type { Kitchen } from "../modules/Kitchen";
import type { Popularity } from "../modules/Popularity";
import type { Restaurant } from "../modules/Restaurant";
import type { WaiterManager } from "../modules/WaiterManager";
import { DOCUMENT_VERSION, type GameDocument } from "./gameDocument";
import { storeSave } from "./saveStorage";

const SECONDS_BETWEEN_SAVES = 60;

export interface SavedModules {
  restaurant: Restaurant;
  kitchen: Kitchen;
  economy: Economy;
  popularity: Popularity;
  waiters: WaiterManager;
}

export class GameSaver {
  private readonly modules: SavedModules;
  private readonly saveId: string;
  private readonly name: string;
  private secondsUntilSave = SECONDS_BETWEEN_SAVES;
  private lastSeenAt: number;

  constructor(modules: SavedModules, gameDocument: GameDocument, events: Events) {
    this.modules = modules;
    this.saveId = gameDocument.saveId;
    this.name = gameDocument.name;
    this.lastSeenAt = gameDocument.lastSeenAt;
    events.on("cookStarted", () => this.save());
    events.on("dishPutOnServingTable", () => this.save());
  }

  update(seconds: number): void {
    this.lastSeenAt = Date.now();
    this.secondsUntilSave -= seconds;
    if (this.secondsUntilSave <= 0) {
      this.save();
    }
  }

  save(): void {
    this.secondsUntilSave = SECONDS_BETWEEN_SAVES;
    storeSave(this.createGameDocument());
  }

  private createGameDocument(): GameDocument {
    const { restaurant, kitchen, economy, popularity, waiters } = this.modules;
    return {
      version: DOCUMENT_VERSION,
      saveId: this.saveId,
      name: this.name,
      lastSeenAt: this.lastSeenAt,
      restaurant: restaurant.room,
      kitchen: kitchen.contents,
      economy: { coins: economy.coins },
      popularity: { percent: popularity.percent },
      waiters: { count: waiters.waiterCount },
    };
  }
}
