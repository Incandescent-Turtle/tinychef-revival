/** Undefined if the list is empty. */
export function pickRandom<Item>(list: readonly Item[]): Item | undefined {
  return list[Math.floor(Math.random() * list.length)];
}
