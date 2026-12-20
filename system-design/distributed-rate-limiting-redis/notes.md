# Distributed Rate Limiting: Sliding Window Counter

Fixed window counters allow bursts at window boundaries (e.g., 100 requests at 00:59 and 100 requests at 01:00). Sliding window logs solve this but consume immense memory. The hybrid approach is the **Sliding Window Counter** using Redis sorted sets (ZSET).

## Redis Implementation Strategy

Use a Redis ZSET per user/IP where:
- Score = Timestamp (milliseconds)
- Member = Unique request ID (UUID)

### Lua Script Atomic Execution

```lua
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local clearBefore = now - window

redis.call('ZREMRANGEBYSCORE', key, 0, clearBefore)
local currentRequests = redis.call('ZCARD', key)

if currentRequests < limit then
    redis.call('ZADD', key, now, ARGV[4])
    redis.call('PEXPIRE', key, window)
    return 1
else
    return 0
end
```

## Trade-offs
- **Accuracy:** Approximate due to counter estimation, but perfect for sliding logs.
- **Memory:** O(N) where N is max requests in window. Keep TTLs tight.
- **Cluster Mode:** Ensure user keys hash to the same Redis slot using hash tags (e.g., `{user_123}:ratelimit`).