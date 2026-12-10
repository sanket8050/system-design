import { RedisRateLimiter } from './rate-limiter';
import Redis from 'ioredis';

jest.mock('ioredis');

describe('RedisRateLimiter', () => {
  let redisMock: jest.Mocked<Redis>;
  let limiter: RedisRateLimiter;

  beforeEach(() => {
    redisMock = new Redis() as jest.Mocked<Redis>;
    limiter = new RedisRateLimiter({
      redis: redisMock,
      windowMs: 60000,
      maxRequests: 2,
    });
  });

  test('allows requests within limit', async () => {
    redisMock.eval.mockResolvedValueOnce(1);
    redisMock.zcard.mockResolvedValueOnce(1);

    const res = await limiter.consume('user_123');
    expect(res.allowed).toBe(true);
    expect(res.remaining).toBe(1);
  });

  test('blocks requests exceeding limit', async () => {
    redisMock.eval.mockResolvedValueOnce(0);
    redisMock.zcard.mockResolvedValueOnce(2);

    const res = await limiter.consume('user_123');
    expect(res.allowed).toBe(false);
    expect(res.remaining).toBe(0);
  });
});