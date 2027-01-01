# Express Rate Limiting Middleware

Integrate the `DistributedRateLimiter` at the API gateway or Node.js service boundary.

## Failure Modes & Fallbacks
- **Redis Failure**: Fail open (allow traffic) or fail closed (reject)? For core analytics, fail open. For auth endpoints, fail closed.
- **Headers**: Return standard rate limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`).