export interface StorageRecord {
  id: string;
  state: string;
  lastFencingToken: number;
  updatedAt: Date;
}

export class FencingStorageGuard {
  private storage: Map<string, StorageRecord> = new Map();

  public commitWithToken(
    id: string,
    newState: string,
    fencingToken: number
  ): { success: boolean; error?: string } {
    const existing = this.storage.get(id);

    if (existing && fencingToken <= existing.lastFencingToken) {
      return {
        success: false,
        error: `Stale fencing token ${fencingToken}. Current max is ${existing.lastFencingToken}`,
      };
    }

    this.storage.set(id, {
      id,
      state: newState,
      lastFencingToken: fencingToken,
      updatedAt: new Date(),
    });

    return { success: true };
  }

  public getRecord(id: string): StorageRecord | undefined {
    return this.storage.get(id);
  }
}