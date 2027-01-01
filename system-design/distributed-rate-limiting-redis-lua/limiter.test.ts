import Redis from 'ioredis-mock';
import { DistributedRateLimiter } from './sliding-window-limiter';

describe('DistributedRateLimiter', () => {
  let redis: Redis;
  let limiter: DistributedRateLimiter;

  beforeEach(() => {
    redis = new Redis();
    limiter = new DistributedRateLimiter(redis as unknown as Redis);
  });

  test('allows requests within limit', async () => {
    const allowed1 = await limiter.checkLimit('user_123', 60000, 2);
    const allowed2 = await limiter.checkLimit('user_123', 60000, 2);
    
    expect(allowed1).toBe(true);
    expect(allowed2).toBe(true);
  });

  test('blocks requests exceeding limit', async () => {
    await limiter.checkLimit('user_123', 60000, 1);
    const allowed2 = await limiter.checkLimit('user_123', 60000, 1);
    
    expect(allowed2).toBe(false);
  });
});