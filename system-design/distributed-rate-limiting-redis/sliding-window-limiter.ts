import Redis from 'ioredis';

export interface RateLimiterOptions {
  redis: Redis;
  windowMs: number;
  maxRequests: number;
}

export class SlidingWindowRateLimiter {
  private redis: Redis;
  private windowMs: number;
  private maxRequests: number;

  constructor(options: RateLimiterOptions) {
    this.redis = options.redis;
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
  }

  async isAllowed(identifier: string, requestId: string): Promise<boolean> {
    const now = Date.now();
    const clearBefore = now - this.windowMs;
    const key = `{ratelimit}:${identifier}`;

    const luaScript = `
      redis.call('ZREMRANGEBYSCORE', KEYS[1], 0, ARGV[1])
      local count = redis.call('ZCARD', KEYS[1])
      if count < tonumber(ARGV[2]) then
        redis.call('ZADD', KEYS[1], ARGV[3], ARGV[4])
        redis.call('PEXPIRE', KEYS[1], ARGV[5])
        return 1
      else
        return 0
      end
    `;

    const result = await this.redis.eval(
      luaScript,
      1,
      key,
      clearBefore.toString(),
      this.maxRequests.toString(),
      now.toString(),
      requestId,
      this.windowMs.toString()
    );

    return result === 1;
  }
}