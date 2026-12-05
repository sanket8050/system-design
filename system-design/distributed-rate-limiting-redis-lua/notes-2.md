# Production Considerations & Edge Cases

## Redis Cluster Limitations
- Lua scripts in Redis Cluster require all keys to hash to the same hash slot.
- Use **Hash Tags** `{}:` to force keys onto the same shard:
  `const key = `{rate:limit:${userId}}`;

## Fail-Open Strategy
- If Redis goes down, do not block all user traffic.
- Wrap rate limiter execution in a `try/catch` and **fail-open** (allow request) while emitting a high-priority metrics alert.

## Client Headers
Standardize rate-limiting response headers:
- `X-RateLimit-Limit`: Maximum allowed requests.
- `X-RateLimit-Remaining`: Remaining requests in current window.
- `X-RateLimit-Reset`: Epoch timestamp when window resets.