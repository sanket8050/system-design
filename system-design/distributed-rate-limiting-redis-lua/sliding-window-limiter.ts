import Redis from 'ioredis';

export const SLIDING_WINDOW_SCRIPT = `
local key = KEYS[1]
local window = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local now = tonumber(ARGV[3])

local clearBefore = now - window
redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)

local currentRequests = redis.call('ZCARD', key)
if currentRequests < limit then
    redis.call('ZADD', key, now, now)
    redis.call('PEXPIRE', key, window)
    return 1
else
    return 0
end
`;

export class DistributedRateLimiter {
  constructor(private redis: Redis) {}

  async checkLimit(identifier: string, windowMs: number, maxRequests: number): Promise<boolean> {
    const key = `ratelimit:${identifier}`;
    const now = Date.now();
    
    const result = await this.redis.eval(
      SLIDING_WINDOW_SCRIPT,
      1,
      key,
      windowMs,
      maxRequests,
      now
    );

    return result === 1;
  }
}