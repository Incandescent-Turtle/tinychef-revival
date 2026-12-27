import { useEffect, useState } from "preact/hooks";
import type { Events } from "../kernel/events";
import type { Kitchen, Recipe } from "../modules/Kitchen";
import { MessageBox } from "./MessageBox";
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
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    events.on("stoveClicked", ({ stoveId }) => {
      const dish = kitchen.dishesByStove[stoveId];
      if (!dish) setChosenStoveId(stoveId);
      if (dish?.isReady) serve(stoveId);
    });
  }, []);

  function closeMenu() {
    setChosenStoveId(null);
  }

  function cook(stoveId: string, recipeId: string) {
    const result = kitchen.startCooking({ stoveId, recipeId, now: Date.now() });
    closeMenu();
    if (!result.ok) setMessage(result.message);
  }

  function serve(stoveId: string) {
    const result = kitchen.serveDish({ stoveId });
    if (!result.ok) setMessage(result.message);
  }

  if (message) return <MessageBox message={message} onClose={() => setMessage(null)} />;
  if (!chosenStoveId) return null;
  return <RecipeMenu recipes={recipes} onChoose={(recipeId) => cook(chosenStoveId, recipeId)} onClose={closeMenu} />;
}
