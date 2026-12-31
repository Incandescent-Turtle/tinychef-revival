import { useEffect, useState } from "preact/hooks";
import type { Events } from "../kernel/events";
import type { Economy } from "../modules/Economy";
import type { Kitchen, Recipe } from "../modules/Kitchen";
import type { Popularity } from "../modules/Popularity";
import { CoinCounter } from "./CoinCounter";
import { MessageBox } from "./MessageBox";
import { PopularityCounter } from "./PopularityCounter";
import { RecipeMenu } from "./RecipeMenu";

interface AppProps {
  recipes: Recipe[];
  kitchen: Kitchen;
  economy: Economy;
  popularity: Popularity;
  events: Events;
}

/** Everything drawn on top of the restaurant. */
export function App({ recipes, kitchen, economy, popularity, events }: AppProps) {
  /** The stove the player is choosing a dish for, if any. */
  const [chosenStoveId, setChosenStoveId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    events.on("furnitureClicked", ({ furnitureId, kind }) => {
      if (kind === "stove") {
        handleStoveClick(furnitureId);
      }
    });
  }, []);

  function handleStoveClick(stoveId: string) {
    const dish = kitchen.dishesByStoveId[stoveId];
    if (!dish) {
      setChosenStoveId(stoveId);
    }
    if (dish?.isReady) {
      putDishOnServingTable(stoveId);
    }
  }

  function closeMenu() {
    setChosenStoveId(null);
  }

  function cook(stoveId: string, recipeId: string) {
    const result = kitchen.startCooking({ stoveId, recipeId, now: Date.now() });
    closeMenu();
    if (!result.ok) {
      setMessage(result.message);
    }
  }

  function putDishOnServingTable(stoveId: string) {
    const result = kitchen.putDishOnServingTable({ stoveId });
    if (!result.ok) {
      setMessage(result.message);
    }
  }

  /** At most one popup shows at a time, and messages come first. */
  function renderPopup() {
    if (message) {
      return <MessageBox message={message} onClose={() => setMessage(null)} />;
    }
    if (!chosenStoveId) {
      return null;
    }
    return <RecipeMenu recipes={recipes} onChoose={(recipeId) => cook(chosenStoveId, recipeId)} onClose={closeMenu} />;
  }

  return (
    <>
      <div class="counters">
        <CoinCounter economy={economy} events={events} />
        <PopularityCounter popularity={popularity} events={events} />
      </div>
      {renderPopup()}
    </>
  );
}
