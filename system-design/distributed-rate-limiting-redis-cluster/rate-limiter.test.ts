import { DistributedRateLimiter } from './sliding-window-limiter';
import Redis from 'ioredis';

jest.mock('ioredis');

describe('DistributedRateLimiter', () => {
  let mockRedis: jest.Mocked<Redis>;
  let limiter: DistributedRateLimiter;

  beforeEach(() => {
    mockRedis = new Redis() as jest.Mocked<Redis>;
    limiter = new DistributedRateLimiter(mockRedis, 60, 5);
  });

  it('allows requests within limit', async () => {
    mockRedis.eval.mockResolvedValueOnce([1, 3]);

    const result = await limiter.checkLimit('user_999');

    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
    expect(mockRedis.eval).toHaveBeenCalledTimes(1);
  });

  it('blocks requests exceeding limit', async () => {
    mockRedis.eval.mockResolvedValueOnce([0, 5]);

    const result = await limiter.checkLimit('user_999');

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });
});