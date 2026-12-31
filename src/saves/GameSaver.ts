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
  private secondsUntilSave = SECONDS_BETWEEN_SAVES;

  constructor(modules: SavedModules, events: Events) {
    this.modules = modules;
    events.on("cookStarted", () => this.save());
    events.on("dishPutOnServingTable", () => this.save());
  }

  update(seconds: number): void {
    this.secondsUntilSave -= seconds;
    if (this.secondsUntilSave <= 0) {
      this.save();
    }
  }

  private save(): void {
    this.secondsUntilSave = SECONDS_BETWEEN_SAVES;
    storeSave(this.createGameDocument());
  }

  private createGameDocument(): GameDocument {
    const { restaurant, kitchen, economy, popularity, waiters } = this.modules;
    return {
      version: DOCUMENT_VERSION,
      lastSeenAt: Date.now(),
      restaurant: restaurant.room,
      kitchen: kitchen.contents,
      economy: { coins: economy.coins },
      popularity: { percent: popularity.percent },
      waiters: { count: waiters.waiterCount },
    };
  }
}
