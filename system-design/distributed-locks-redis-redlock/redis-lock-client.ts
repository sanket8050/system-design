import { Redis } from 'ioredis';
import { randomBytes } from 'crypto';

export class RedisLockClient {
  private client: Redis;

  constructor(redisUrl: string) {
    this.client = new Redis(redisUrl);
  }

  async acquire(resource: string, ttlMs: number): Promise<string | null> {
    const value = randomBytes(16).toString('hex');
    const acquired = await this.client.set(resource, value, 'PX', ttlMs, 'NX');
    return acquired === 'OK' ? value : null;
  }

  async release(resource: string, value: string): Promise<boolean> {
    const script = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
          return redis.call("del", KEYS[1])
      else
          return 0
      end
    `;
    const result = await this.client.eval(script, 1, resource, value);
    return result === 1;
  }
}
