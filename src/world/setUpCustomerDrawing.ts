import type { Application, Container } from "pixi.js";
import type { Clock } from "../kernel/Clock";
import type { Events } from "../kernel/events";
import type { CustomerManager } from "../modules/CustomerManager";
import { createCustomerDrawing, updateCustomerDrawing, type CustomerDrawing } from "./drawCustomer";

/** Adds a figure when a customer arrives, removes it when they leave, and moves them all on every redraw. */
export function setUpCustomerDrawing(
  furnitureAndPeople: Container,
  customers: CustomerManager,
  clock: Clock,
  events: Events,
  pixiApp: Application,
): void {
  const drawings = new Map<string, CustomerDrawing>();

  events.on("customerArrived", ({ customerId }) => {
    const drawing = createCustomerDrawing();
    drawings.set(customerId, drawing);
    furnitureAndPeople.addChild(drawing.container);
  });
  events.on("customerLeft", ({ customerId }) => {
    drawings.get(customerId)?.container.destroy({ children: true });
    drawings.delete(customerId);
  });
  pixiApp.ticker.add(() => {
    const fractionOfStep = clock.getFractionOfStep(Date.now());
    for (const customer of customers.list) {
      const drawing = drawings.get(customer.id);
      if (drawing) {
        updateCustomerDrawing(drawing, customer, fractionOfStep);
      }
    }
  });
}
