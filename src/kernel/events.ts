import type { FurnitureKind } from "../modules/Restaurant";

/** Every event in the game, and what each one carries. */
export interface GameEvents {
  // Kitchen
  cookStarted: { stoveId: string; recipeId: string; finishAt: number };
  cookFinished: { stoveId: string; recipeId: string };
  dishPutOnServingTable: { recipeId: string; servingsAdded: number; servingTableId: string };
  servingTaken: { recipeId: string; servingsLeft: number; servingTableId: string };

  // Plates on customers' tables
  foodPutOnTable: { tableId: string; recipeId: string };
  plateEmptied: { tableId: string; recipeId: string };
  plateCleaned: { tableId: string };

  // Economy
  coinsSpent: { amount: number; reason: string };
  coinsEarned: { amount: number; source: string };

  // Customers
  customerArrived: { customerId: string };
  customerPaid: { customerId: string; amount: number };
  customerLeft: { customerId: string };

  // Waiters
  waiterArrived: { waiterId: string };
  waiterLeft: { waiterId: string };

  // Popularity
  popularityChanged: { from: number; to: number };

  // Clicks in the room
  furnitureClicked: { furnitureId: string; kind: FurnitureKind };
}

type EventName = keyof GameEvents;
type Listener<Name extends EventName> = (event: GameEvents[Name]) => void;

/** Lets one part of the game announce that something happened, and other parts react. */
export class Events {
  private readonly listeners: { [Name in EventName]?: Listener<Name>[] } = {};

  /** Calls the listener every time the event is announced. */
  on<Name extends EventName>(name: Name, listener: Listener<Name>): void {
    this.listeners[name] ??= [];
    this.listeners[name].push(listener);
  }

  /** Announces an event. */
  emit<Name extends EventName>(name: Name, event: GameEvents[Name]): void {
    for (const listener of this.listeners[name] ?? []) {
      listener(event);
    }
  }
}
