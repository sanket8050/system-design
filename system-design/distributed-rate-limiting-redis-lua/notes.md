# Distributed Rate Limiting: Sliding Window Counter via Redis Lua

## The Problem
In distributed microservices, standard application-layer rate limiting fails due to race conditions. Checking a counter, evaluating a threshold, and incrementing it are non-atomic operations across multiple instances.

## Why Redis + Lua?
- Redis single-threaded execution model guarantees atomicity.
- Lua scripts execute entirely within Redis without yielding, preventing interleaved commands.
- Avoids network round-trip overhead of multi-command transactions (MULTI/EXEC).

## Algorithm: Sliding Window Log vs Counter
- **Logs**: Exact, but high memory footprint (stores every timestamp).
- **Counters (Chosen)**: Fixed window memory-efficient, but allows bursts at window edges. *Sliding Window Counter* approximates this by blending the previous window count with the current window weight.

```lua
-- Sliding window rate limiter lua script
local key = KEYS[1]
local window = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
local now = tonumber(ARGV[3])

local clearBefore = now - window
redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)

local currentCount = redis.call('ZCARD', key)
if currentCount >= limit then
    return 0
end

redis.call('ZADD', key, now, now)
redis.call('EXPIRE', key, math.ceil(window / 1000))
return 1
```