const HOP = [{ transform: "none" }, { transform: "translateY(-6px)" }, { transform: "none" }];
const HOP_MILLISECONDS = 300;

/** Makes something on the screen hop once, to show that it changed. */
export function hop(element: HTMLElement | null): void {
  element?.animate(HOP, HOP_MILLISECONDS);
}
