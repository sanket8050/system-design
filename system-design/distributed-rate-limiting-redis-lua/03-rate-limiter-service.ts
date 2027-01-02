import Redis from 'ioredis';
import * as fs from 'fs';
import * as path from 'path';

export class DistributedRateLimiter {
  private redis: Redis;
  private luaScript: string;

  constructor(redisClient: Redis) {
    this.redis = redisClient;
    this.luaScript = fs.readFileSync(
      path.join(__dirname, '02-token-bucket.lua'),
      'utf-8'
    );
  }

  async consume(
    identifier: string,
    capacity: number,
    refillRate: number,
    cost: number = 1
  ): Promise<{ allowed: boolean; remainingTokens: number }> {
    const key = `rate_limit:${identifier}`;
    const now = Date.now() / 1000;

    const result = (await this.redis.eval(
      this.luaScript,
      1,
      key,
      capacity,
      refillRate,
      cost,
      now
    )) as [number, number];

    return {
      allowed: result[0] === 1,
      remainingTokens: Number(result[1]),
    };
  }
}
