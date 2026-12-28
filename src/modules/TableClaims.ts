/** Remembers which waiter is looking after each customers' table, so two waiters don't do the same job. */
export class TableClaims {
  private readonly waiterIdByTableId = new Map<string, string>();

  isClaimed(tableId: string): boolean {
    return this.waiterIdByTableId.has(tableId);
  }

  claim(tableId: string, waiterId: string): void {
    this.waiterIdByTableId.set(tableId, waiterId);
  }

  /** Does nothing if the table isn't claimed by this waiter. */
  release(tableId: string, waiterId: string): void {
    if (this.waiterIdByTableId.get(tableId) === waiterId) {
      this.waiterIdByTableId.delete(tableId);
    }
  }

  releaseAll(): void {
    this.waiterIdByTableId.clear();
  }
}
