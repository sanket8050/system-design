import { Redis } from 'ioredis';
import { randomBytes } from 'crypto';

export class RedlockManager {
  private clients: Redis[];
  private retryCount: number;
  private retryDelayMs: number;

  constructor(redisUrls: string[], retryCount = 3, retryDelayMs = 200) {
    this.clients = redisUrls.map(url => new Redis(url));
    this.retryCount = retryCount;
    this.retryDelayMs = retryDelayMs;
  }

  private async acquireInstance(client: Redis, resource: string, val: string, ttl: number): Promise<boolean> {
    try {
      const res = await client.set(resource, val, 'PX', ttl, 'NX');
      return res === 'OK';
    } catch {
      return false;
    }
  }

  async acquire(resource: string, ttl: number): Promise<string | null> {
    const val = randomBytes(16).toString('hex');
    const quorum = Math.floor(this.clients.length / 2) + 1;

    for (let attempt = 0; attempt < this.retryCount; attempt++) {
      const startTime = Date.now();
      let successes = 0;

      const promises = this.clients.map(client => this.acquireInstance(client, resource, val, ttl));
      const results = await Promise.all(promises);

      successes = results.filter(Boolean).length;
      const elapsed = Date.now() - startTime;
      const validity = ttl - elapsed - (ttl * 0.01 + 20); // Drift allowance

      if (successes >= quorum && validity > 0) {
        return val;
      }

      // Cleanup partial locks
      await this.release(resource, val);
      await new Promise(resolve => setTimeout(resolve, Math.random() * this.retryDelayMs));
    }

    return null;
  }

  async release(resource: string, val: string): Promise<void> {
    const script = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
          return redis.call("del", KEYS[1])
      else
          return 0
      end
    `;
    await Promise.all(
      this.clients.map(client => client.eval(script, 1, resource, val).catch(() => {}))
    );
  }
}
