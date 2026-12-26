import Redis from 'ioredis';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSeconds: number;
}

const SLIDING_WINDOW_LUA_SCRIPT = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]

-- Clear expired entries
redis.call('ZREMRANGEBYSCORE', key, 0, now - window)

-- Count current requests in window
local current_requests = redis.call('ZCARD', key)

if current_requests < limit then
    redis.call('ZADD', key, now, member)
    redis.call('EXPIRE', key, math.ceil(window / 1000))
    return {1, limit - current_requests - 1}
else
    return {0, 0}
end
`;

export class DistributedRateLimiter {
  constructor(private redis: Redis) {}

  async checkLimit(
    identifier: string,
    limit: number,
    windowMs: number
  ): Promise<RateLimitResult> {
    const key = `rate_limit:${identifier}`;
    const now = Date.now();
    const uniqueMember = `${now}-${Math.random()}`;

    const result = (await this.redis.eval(
      SLIDING_WINDOW_LUA_SCRIPT,
      1,
      key,
      now,
      windowMs,
      limit,
      uniqueMember
    )) as [number, number];

    const [isAllowed, remaining] = result;

    return {
      allowed: isAllowed === 1,
      remaining,
      resetAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }
}