import { Request, Response, NextFunction } from 'express';
import { DistributedRateLimiter } from './rate-limiter';

interface RateLimitMiddlewareOptions {
  limiter: DistributedRateLimiter;
  limit: number;
  windowMs: number;
  keyGenerator?: (req: Request) => string;
}

export function createRateLimitMiddleware(options: RateLimitMiddlewareOptions) {
  const {
    limiter,
    limit,
    windowMs,
    keyGenerator = (req) => req.ip || 'anonymous',
  } = options;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const identifier = keyGenerator(req);

    try {
      const result = await limiter.checkLimit(identifier, limit, windowMs);

      res.setHeader('X-RateLimit-Limit', result.limit);
      res.setHeader('X-RateLimit-Remaining', result.remaining);
      res.setHeader('X-RateLimit-Reset', Math.ceil(result.resetTimestamp / 1000));

      if (!result.allowed) {
        res.status(429).json({
          error: 'Too Many Requests',
          retryAfter: Math.ceil(windowMs / 1000),
        });
        return;
      }

      next();
    } catch (error) {
      // Fail-open strategy on Redis outage
      console.error('Rate limiter failed, failing open:', error);
      next();
    }
  };
}
