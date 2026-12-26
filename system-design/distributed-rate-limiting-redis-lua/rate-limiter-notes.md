# Distributed Rate Limiting via Redis & Lua

When scaling out API gateways, in-memory rate limiters break down because multiple application instances cannot share counters accurately without a central data store.

## The Race Condition Problem
If you use separate `GET` and `INCR` commands in Node.js against Redis, you introduce a race condition. Two concurrent requests can read the same counter value, increment independently, and write back a stale count.

## Solution: Atomic Lua Execution
Redis evaluates Lua scripts atomically. By pushing the sliding-window or token-bucket logic directly into Redis via `EVAL`, we guarantee zero race conditions without locking application threads.

### Sliding Window Counter Strategy
1. Use a sorted set (`ZSET`) where scores are timestamps and members are unique request identifiers (or UUIDs).
2. Remove elements older than `now - window_size` using `ZREMRANGEBYSCORE`.
3. Count remaining elements using `ZCARD`.
4. If count < limit, add the current request timestamp using `ZADD` and set expiry.
5. Return allowed/denied status.