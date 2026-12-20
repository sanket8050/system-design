import { Request, Response, NextFunction } from 'express';
import { SlidingWindowRateLimiter } from './sliding-window-limiter';
import { randomUUID } from 'crypto';

export function createRateLimitMiddleware(
  limiter: SlidingWindowRateLimiter,
  keyGenerator: (req: Request) => string = (req) => req.ip || 'anonymous'
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const identifier = keyGenerator(req);
    const requestId = randomUUID();

    try {
      const allowed = await limiter.isAllowed(identifier, requestId);

      res.setHeader('X-RateLimit-Limit', '100');
      
      if (!allowed) {
        res.status(429).json({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.'
        });
        return;
      }

      next();
    } catch (error) {
      // Fail-open strategy to prevent Redis outages from taking down the API
      console.error('Rate limiter failed, failing open:', error);
      next();
    }
  };
}