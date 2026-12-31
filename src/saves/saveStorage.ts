import { DOCUMENT_VERSION, type GameDocument } from "./gameDocument";

const STORAGE_KEY = "tinychef-save";

/** Returns undefined if there's no save, and throws if there's one that can't be read. */
export async function loadSave(): Promise<GameDocument | undefined> {
  const text = localStorage.getItem(STORAGE_KEY);
  if (text === null) {
    return undefined;
  }
  return parseSave(text);
}

// It's async so that a full localStorage shows an error in the console instead of interrupting the game.
export async function storeSave(gameDocument: GameDocument): Promise<void> {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(gameDocument));
}

function parseSave(text: string): GameDocument {
  let save: GameDocument;
  try {
    save = JSON.parse(text);
  } catch (error) {
    throw new Error("The saved game is damaged", { cause: error });
  }

  if (typeof save?.version !== "number") {
    throw new Error("The saved game is damaged: it has no version");
  }
  if (save.version > DOCUMENT_VERSION) {
    throw new Error("The saved game is from a newer version of the game");
  }
  return save;
}
