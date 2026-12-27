/** Every event in the game, and what each one carries. */
export interface GameEvents {
  stoveClicked: { stoveId: string };
  cookStarted: { stoveId: string; recipeId: string; finishAt: number };
  cookFinished: { stoveId: string; recipeId: string };
  dishServed: { recipeId: string; servings: number; servingTableId: string };
  coinsSpent: { amount: number; reason: string };
  customerArrived: { customerId: string };
}

type EventName = keyof GameEvents;
type Listener<Name extends EventName> = (event: GameEvents[Name]) => void;

/** Lets one part of the game announce that something happened, and other parts react. */
export class Events {
  private readonly listeners: { [Name in EventName]: Listener<Name>[] } = {
    stoveClicked: [],
    cookStarted: [],
    cookFinished: [],
    dishServed: [],
    coinsSpent: [],
    customerArrived: [],
  };

  /** Calls the listener every time the event is announced. */
  on<Name extends EventName>(name: Name, listener: Listener<Name>): void {
    this.listeners[name].push(listener);
  }

  /** Announces an event. */
  emit<Name extends EventName>(name: Name, event: GameEvents[Name]): void {
    for (const listener of this.listeners[name]) {
      listener(event);
    }
  }
}
