interface WriteRequest {
  clientId: string;
  fencingToken: number;
  payload: string;
}

export class FencedResourceServer {
  private lastSeenToken = 0;
  private storage: Map<string, string> = new Map();

  write(req: WriteRequest): { success: boolean; error?: string } {
    if (req.fencingToken <= this.lastSeenToken) {
      return {
        success: false,
        error: `Stale fencing token: ${req.fencingToken}. Last seen: ${this.lastSeenToken}`,
      };
    }

    this.lastSeenToken = req.fencingToken;
    this.storage.set('resource', req.payload);
    return { success: true };
  }

  read(): string | undefined {
    return this.storage.get('resource');
  }
}
