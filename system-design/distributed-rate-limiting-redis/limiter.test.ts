import { SlidingWindowRateLimiter } from './sliding-window-limiter';
import Redis from 'ioredis';

jest.mock('ioredis');

describe('SlidingWindowRateLimiter', () => {
  let redisMock: jest.Mocked<Redis>;
  let limiter: SlidingWindowRateLimiter;

  beforeEach(() => {
    redisMock = new Redis() as jest.Mocked<Redis>;
    limiter = new SlidingWindowRateLimiter({
      redis: redisMock,
      windowMs: 60000,
      maxRequests: 2
    });
  });

  it('should allow requests under the limit', async () => {
    redisMock.eval.mockResolvedValueOnce(1);

    const allowed = await limiter.isAllowed('user_123', 'req_1');
    expect(allowed).toBe(true);
    expect(redisMock.eval).toHaveBeenCalledTimes(1);
  });

  it('should block requests over the limit', async () => {
    redisMock.eval.mockResolvedValueOnce(0);

    const allowed = await limiter.isAllowed('user_123', 'req_3');
    expect(allowed).toBe(false);
  });
});