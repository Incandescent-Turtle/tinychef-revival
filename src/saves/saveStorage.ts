import { DOCUMENT_VERSION, type GameDocument } from "./gameDocument";

const SAVE_KEY_START = "tinychef-save-";
const LAST_PLAYED_KEY = "tinychef-last-played";

/** Returns undefined if nothing has been played yet, and throws if the save is missing or can't be read. */
export async function loadLastPlayedSave(): Promise<GameDocument | undefined> {
  const saveId = localStorage.getItem(LAST_PLAYED_KEY);
  if (saveId === null) {
    return undefined;
  }
  const text = localStorage.getItem(getSaveKey(saveId));
  if (text === null) {
    throw new Error("The last save played is missing");
  }
  return parseSave(text);
}

/** Stores a new game and makes it the last one played. */
export async function storeNewGame(gameDocument: GameDocument): Promise<void> {
  await storeSave(gameDocument);
  localStorage.setItem(LAST_PLAYED_KEY, gameDocument.saveId);
}

// It's async so that a full localStorage shows an error in the console instead of interrupting the game.
export async function storeSave(gameDocument: GameDocument): Promise<void> {
  localStorage.setItem(getSaveKey(gameDocument.saveId), JSON.stringify(gameDocument));
}

function getSaveKey(saveId: string): string {
  return SAVE_KEY_START + saveId;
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
