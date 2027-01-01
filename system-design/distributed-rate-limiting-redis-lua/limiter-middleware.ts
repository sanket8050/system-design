import { Request, Response, NextFunction } from 'express';
import { DistributedRateLimiter } from './sliding-window-limiter';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  limiter: DistributedRateLimiter;
  keyGenerator?: (req: Request) => string;
}

export function rateLimitMiddleware(options: RateLimitOptions) {
  const getKey = options.keyGenerator || ((req: Request) => req.ip || 'anonymous');

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const identifier = getKey(req);
      const allowed = await options.limiter.checkLimit(identifier, options.windowMs, options.max);

      if (!allowed) {
        res.setHeader('Retry-After', Math.ceil(options.windowMs / 1000));
        res.status(429).json({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.'
        });
        return;
      }

      next();
    } catch (error) {
      console.error('Rate limiter error, failing open:', error);
      next();
    }
  };
}