# Express Rate Limiter Middleware Pattern

Integrating the Redis limiter into an Express API Gateway or downstream microservice requires handling connection failures gracefully (fail-open vs fail-closed).

## Failure Modes
- **Fail-Open:** If Redis goes down, allow traffic. Preferred for user-facing apps where availability beats strict throttling.
- **Fail-Closed:** If Redis goes down, drop traffic. Preferred for internal payment APIs under attack.

## Headers to Return
Standardize rate limit headers per RFC draft:
- `X-RateLimit-Limit`: Max requests per window
- `X-RateLimit-Remaining`: Requests left in current window
- `X-RateLimit-Reset`: Epoch timestamp when window resets