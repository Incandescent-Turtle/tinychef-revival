import type { Application, Container } from "pixi.js";
import type { Clock } from "../kernel/Clock";
import type { Events } from "../kernel/events";
import type { CustomerManager } from "../modules/CustomerManager";
import type { Waiter } from "../modules/Waiter";
import type { WaiterManager } from "../modules/WaiterManager";
import { createCustomerFigure } from "./createCustomerFigure";
import { createWaiterFigure } from "./createWaiterFigure";
import { updatePersonFigure, type PersonFigure, type Pose } from "./personFigure";

/** Adds a figure when someone arrives, removes it when they leave, and updates them all on every redraw. */
export function setUpPeopleDrawing(
  furnitureAndPeople: Container,
  customers: CustomerManager,
  waiters: WaiterManager,
  clock: Clock,
  events: Events,
  pixiApp: Application,
): void {
  const figuresByPersonId = new Map<string, PersonFigure>();

  events.on("customerArrived", ({ customerId }) => addFigure(customerId, createCustomerFigure()));
  events.on("customerLeft", ({ customerId }) => removeFigure(customerId));
  events.on("waiterArrived", ({ waiterId }) => addFigure(waiterId, createWaiterFigure()));
  events.on("waiterLeft", ({ waiterId }) => removeFigure(waiterId));
  pixiApp.ticker.add(updateFigures);

  function addFigure(personId: string, figure: PersonFigure): void {
    figuresByPersonId.set(personId, figure);
    furnitureAndPeople.addChild(figure.container);
  }

  function removeFigure(personId: string): void {
    figuresByPersonId.get(personId)?.container.destroy({ children: true });
    figuresByPersonId.delete(personId);
  }

  function updateFigures(): void {
    const fractionOfStep = clock.getFractionOfStep(Date.now());
    for (const { id, person, isSeated } of customers.list) {
      const figure = figuresByPersonId.get(id);
      if (figure) {
        updatePersonFigure(figure, person, isSeated ? "sitting" : "standing", fractionOfStep);
      }
    }
    for (const waiter of waiters.list) {
      const figure = figuresByPersonId.get(waiter.id);
      if (figure) {
        updatePersonFigure(figure, waiter.person, getWaiterPose(waiter), fractionOfStep);
      }
    }
  }
}

function getWaiterPose(waiter: Waiter): Pose {
  // A waiter can clean while still holding food they couldn't deliver.
  if (waiter.isCleaning) {
    return "cleaning";
  }
  if (waiter.isCarryingFood) {
    return "carrying";
  }
  return "standing";
}
