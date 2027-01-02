# Distributed Rate Limiting: Token Bucket via Redis & Lua

When scaling out API gateways, in-memory rate limiting falls apart. You need a centralized store like Redis, but network round-trips for `GET`, check, and `SET` introduce race conditions.

## Why Lua Scripts?
Redis executes Lua scripts atomically. No other client commands can interleave while our rate-limiting logic runs. This eliminates the need for distributed locks (like Redlock) which have edge cases in clock drift.

## Token Bucket Algorithm
- **Capacity**: Max burst size.
- **Refill Rate**: Tokens added per second.
- **Atomic check**: Read current tokens, calculate elapsed time since last request, add new tokens (capped at capacity), deduct 1 if available.