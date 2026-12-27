import { useEffect, useState } from "preact/hooks";
import type { Events } from "../kernel/events";
import type { Kitchen, Recipe } from "../modules/Kitchen";
import { RecipeMenu } from "./RecipeMenu";

interface AppProps {
  recipes: Recipe[];
  kitchen: Kitchen;
  events: Events;
}

/** Everything drawn on top of the restaurant. */
export function App({ recipes, kitchen, events }: AppProps) {
  /** The stove the player is choosing a dish for, if any. */
  const [chosenStoveId, setChosenStoveId] = useState<string | null>(null);

  useEffect(() => {
    events.on("stoveClicked", ({ stoveId }) => {
      const isEmpty = !kitchen.dishesByStove[stoveId];
      if (isEmpty) setChosenStoveId(stoveId);
    });
  }, []);

  if (!chosenStoveId) return null;

  function closeMenu() {
    setChosenStoveId(null);
  }

  function cook(stoveId: string, recipeId: string) {
    kitchen.startCooking({ stoveId, recipeId, now: Date.now() });
    closeMenu();
  }

  return <RecipeMenu recipes={recipes} onChoose={(recipeId) => cook(chosenStoveId, recipeId)} onClose={closeMenu} />;
}
