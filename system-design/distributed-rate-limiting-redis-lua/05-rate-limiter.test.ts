import Redis from 'ioredis';
import { DistributedRateLimiter } from './03-rate-limiter-service';

describe('DistributedRateLimiter', () => {
  let redis: Redis;
  let limiter: DistributedRateLimiter;

  beforeAll(() => {
    redis = new Redis({ host: 'localhost', port: 6379 });
    limiter = new DistributedRateLimiter(redis);
  });

  afterAll(async () => {
    await redis.quit();
  });

  test('should allow requests within capacity and block when exhausted', async () => {
    const userId = 'user_test_123';
    const capacity = 2;
    const refillRate = 0.1;

    const first = await limiter.consume(userId, capacity, refillRate);
    expect(first.allowed).toBe(true);

    const second = await limiter.consume(userId, capacity, refillRate);
    expect(second.allowed).toBe(true);

    const third = await limiter.consume(userId, capacity, refillRate);
    expect(third.allowed).toBe(false);
  });
});
