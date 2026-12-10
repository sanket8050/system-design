import Redis from 'ioredis';

export interface RateLimiterOptions {
  redis: Redis;
  windowMs: number;
  maxRequests: number;
}

export class RedisRateLimiter {
  private redis: Redis;
  private windowMs: number;
  private maxRequests: number;

  constructor(options: RateLimiterOptions) {
    this.redis = options.redis;
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
  }

  private static luaScript = `
    local key = KEYS[1]
    local window = tonumber(ARGV[1])
    local limit = tonumber(ARGV[2])
    local now = tonumber(ARGV[3])
    
    local clearBefore = now - window
    redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)
    
    local currentCount = redis.call('ZCARD', key)
    if currentCount >= limit then
        return 0
    end
    
    redis.call('ZADD', key, now, now)
    redis.call('EXPIRE', key, math.ceil(window / 1000))
    return 1
  `;

  async consume(identifier: string):
    Promise<{ allowed: boolean; remaining: number }> {
    const key = `rate_limit:${identifier}`;
    const now = Date.now();

    const result = await this.redis.eval(
      RedisRateLimiter.luaScript,
      1,
      key,
      this.windowMs,
      this.maxRequests,
      now
    );

    const allowed = result === 1;
    const currentCount = await this.redis.zcard(key);
    const remaining = Math.max(0, this.maxRequests - currentCount);

    return { allowed, remaining };
  }
}