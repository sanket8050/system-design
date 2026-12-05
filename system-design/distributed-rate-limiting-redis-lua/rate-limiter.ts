import Redis from 'ioredis';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetTimestamp: number;
}

const SLIDING_WINDOW_LUA_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowSize = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])

-- Clear old entries outside the current window
redis.call('ZREMRANGEBYSCORE', key, 0, now - windowSize)

-- Count current requests in window
local currentRequests = redis.call('ZCARD', key)

if currentRequests < limit then
    -- Add current request timestamp
    redis.call('ZADD', key, now, now)
    -- Set expiration to clean up idle keys
    redis.call('PEXPIRE', key, windowSize)
    return {1, limit - (currentRequests + 1)}
else
    return {0, 0}
end
`;

export class DistributedRateLimiter {
  constructor(private readonly redis: Redis) {}

  async checkLimit(
    identifier: string,
    limit: number,
    windowMs: number
  ): Promise<RateLimitResult> {
    const key = `rate:limit:${identifier}`;
    const now = Date.now();

    const result = (await this.redis.eval(
      SLIDING_WINDOW_LUA_SCRIPT,
      1,
      key,
      now,
      windowMs,
      limit
    )) as [number, number];

    const allowed = result[0] === 1;
    const remaining = result[1];

    return {
      allowed,
      limit,
      remaining,
      resetTimestamp: now + windowMs,
    };
  }
}
