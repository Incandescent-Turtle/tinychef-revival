import type { Application, Container } from "pixi.js";
import type { Clock } from "../kernel/Clock";
import type { Events } from "../kernel/events";
import type { CustomerManager } from "../modules/CustomerManager";
import { createPersonFigure, updatePersonFigure, type PersonFigure } from "./personFigure";

/** Adds a figure when a customer arrives, removes it when they leave, and moves them all on every redraw. */
export function setUpCustomerDrawing(
  furnitureAndPeople: Container,
  customers: CustomerManager,
  clock: Clock,
  events: Events,
  pixiApp: Application,
): void {
  const figures = new Map<string, PersonFigure>();

  events.on("customerArrived", ({ customerId }) => {
    const figure = createPersonFigure();
    figures.set(customerId, figure);
    furnitureAndPeople.addChild(figure.container);
  });
  events.on("customerLeft", ({ customerId }) => {
    figures.get(customerId)?.container.destroy({ children: true });
    figures.delete(customerId);
  });
  pixiApp.ticker.add(() => {
    const fractionOfStep = clock.getFractionOfStep(Date.now());
    for (const customer of customers.list) {
      const figure = figures.get(customer.id);
      if (figure) {
        updatePersonFigure(figure, customer.person, customer.isSeated, fractionOfStep);
      }
    }
  });
}
