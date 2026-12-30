import Redis from 'ioredis';
import { randomBytes } from 'crypto';

export interface RedlockOptions {
  retryCount?: number;
  retryDelayMs?: number;
  ttlMs?: number;
}

export class RedlockClient {
  private clients: Redis[];
  private ttlMs: number;
  private retryCount: number;
  private retryDelayMs: number;

  constructor(redisNodes: string[], options: RedlockOptions = {}) {
    this.clients = redisNodes.map(node => new Redis(node));
    this.ttlMs = options.ttlMs ?? 10000;
    this.retryCount = options.retryCount ?? 3;
    this.retryDelayMs = options.retryDelayMs = 200;
  }

  private async acquireInstance(client: Redis, resource: string, val: string): Promise<boolean> {
    try {
      const res = await client.set(resource, val, 'PX', this.ttlMs, 'NX');
      return res === 'OK';
    } catch {
      return false;
    }
  }

  private async releaseInstance(client: Redis, resource: string, val: string): Promise<void> {
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    try {
      await client.eval(luaScript, 1, resource, val);
    } catch {
      // swallow network errors during cleanup
    }
  }

  public async acquire(resource: string): Promise<string | null> {
    const val = randomBytes(16).toString('hex');
    const quorum = Math.floor(this.clients.length / 2) + 1;

    for (let attempt = 0; attempt < this.retryCount; attempt++) {
      const startTime = Date.now();
      let acquiredCount = 0;

      const results = await Promise.all(
        this.clients.map(client => this.acquireInstance(client, resource, val))
      );

      acquiredCount = results.filter(Boolean).length;
      const elapsedTime = Date.now() - startTime;
      const validity = this.ttlMs - elapsedTime;

      if (acquiredCount >= quorum && validity > 0) {
        return val;
      }

      // Cleanup partial locks
      await Promise.all(
        this.clients.map(client => this.releaseInstance(client, resource, val))
      );

      await new Promise(res => setTimeout(res, this.retryDelayMs + Math.random() * 50));
    }

    return null;
  }

  public async release(resource: string, val: string): Promise<void> {
    await Promise.all(
      this.clients.map(client => this.releaseInstance(client, resource, val))
    );
  }

  public async close(): Promise<void> {
    await Promise.all(this.clients.map(c => c.quit()));
  }
}