import { useEffect, useRef } from "preact/hooks";
import { formatTime } from "../kernel/formatTime";
import type { Recipe } from "../modules/Kitchen";
import { CoinAmount } from "./CoinAmount";

interface RecipeMenuProps {
  recipes: Recipe[];
  onChoose(recipeId: string): void;
  onClose(): void;
}

export function RecipeMenu({ recipes, onChoose, onClose }: RecipeMenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  // A dialog is hidden until showModal is called. It also lets Escape close the menu.
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} class="menu" onClose={onClose}>
      <h2>Choose a dish</h2>
      {recipes.map((recipe) => (
        <button key={recipe.id} onClick={() => onChoose(recipe.id)}>
          <span>
            <strong>{recipe.name}</strong>
            <br />
            {formatTime(recipe.cookTime)} · {recipe.servings} servings
          </span>
          <CoinAmount amount={recipe.cookCost} />
        </button>
      ))}
      <button class="close" onClick={onClose}>
        Close
      </button>
    </dialog>
  );
}
