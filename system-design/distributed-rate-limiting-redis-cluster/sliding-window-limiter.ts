import Redis from 'ioredis';

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetTimestamp: number;
}

export class DistributedRateLimiter {
  private redis: Redis;
  private windowSizeInSeconds: number;
  private maxRequests: number;

  constructor(redis: Redis, windowSizeInSeconds = 60, maxRequests = 100) {
    this.redis = redis;
    this.windowSizeInSeconds = windowSizeInSeconds;
    this.maxRequests = maxRequests;
  }

  async checkLimit(identifier: string): Promise<RateLimitResult> {
    const now = Date.now();
    const windowMs = this.windowSizeInSeconds * 1000;
    const currentWindowKey = `{rl:${identifier}}:${Math.floor(now / windowMs)}`;
    const previousWindowKey = `{rl:${identifier}}:${Math.floor(now / windowMs) - 1}`;
    const timeIntoCurrentWindow = now % windowMs;
    const weight = (windowMs - timeIntoCurrentWindow) / windowMs;

    const luaScript = `
      local currentKey = KEYS[1]
      local prevKey = KEYS[2]
      local maxReqs = tonumber(ARGV[1])
      local ttl = tonumber(ARGV[2])
      local weight = tonumber(ARGV[3])

      local currentCount = tonumber(redis.call('get', currentKey) or '0')
      local prevCount = tonumber(redis.call('get', prevKey) or '0')

      local estimatedRequests = math.floor(prevCount * weight + currentCount)

      if estimatedRequests >= maxReqs then
        return {0, estimatedRequests}
      end

      redis.call('incr', currentKey)
      redis.call('expire', currentKey, ttl)
      return {1, estimatedRequests + 1}
    `;

    const result = (await this.redis.eval(
      luaScript,
      2,
      currentWindowKey,
      previousWindowKey,
      this.maxRequests,
      this.windowSizeInSeconds * 2,
      weight
    )) as [number, number];

    const [allowedFlag, totalRequests] = result;
    const remaining = Math.max(0, this.maxRequests - totalRequests);
    const resetTimestamp = now + (windowMs - timeIntoCurrentWindow);

    return {
      allowed: allowedFlag === 1,
      limit: this.maxRequests,
      remaining,
      resetTimestamp,
    };
  }
}