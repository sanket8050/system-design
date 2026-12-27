import { Request, Response, NextFunction, RequestHandler } from 'express';
import { DistributedRateLimiter } from './sliding-window-limiter';

export function createRateLimitMiddleware(
  limiter: DistributedRateLimiter,
  keyGenerator: (req: Request) => string = (req) => req.ip || 'anonymous'
): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const identifier = keyGenerator(req);
      const result = await limiter.checkLimit(identifier);

      res.setHeader('X-RateLimit-Limit', result.limit);
      res.setHeader('X-RateLimit-Remaining', result.remaining);
      res.setHeader('X-RateLimit-Reset', Math.ceil(result.resetTimestamp / 1000));

      if (!result.allowed) {
        res.status(429).json({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((result.resetTimestamp - Date.now()) / 1000),
        });
        return;
      }

      next();
    } catch (err) {
      // Fail-open strategy: log the error and let the request through
      console.error('Rate limiter backend failure:', err);
      next();
    }
  };
}