import { loadJson } from "../kernel/loadJson";
import type { GameDocument } from "./gameDocument";

const TEST_STARTS_URL = "dev/starts";

/** from `?start=no-waiters,full-kitchen` in the URL, it returns both names */
export function getTestStartNames(): string[] {
  const names = new URLSearchParams(location.search).get("start");
  if (!import.meta.env.DEV || !names) {
    return [];
  }
  return names.split(",");
}

export async function addTestStarts(gameDocument: GameDocument, names: string[]): Promise<GameDocument> {
  let changedDocument = gameDocument;
  for (const name of names) {
    const changedSections = await loadTestStart(name);
    changedDocument = { ...changedDocument, ...changedSections };
  }
  return changedDocument;
}

async function loadTestStart(name: string): Promise<Partial<GameDocument>> {
  try {
    return await loadJson<Partial<GameDocument>>(`${TEST_STARTS_URL}/${name}.json`);
  } catch (error) {
    throw new Error(`Couldn't load the test start "${name}"`, { cause: error });
  }
}
