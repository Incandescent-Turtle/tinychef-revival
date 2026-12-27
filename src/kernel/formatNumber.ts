/** Turns 1000 into "1,000". */
export function formatNumber(value: number): string {
  return value.toLocaleString("en");
}
