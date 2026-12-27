# Distributed Rate Limiting: Token Bucket vs Sliding Window

When scaling beyond a single instance, local memory rate limiters fail. We need a centralized yet low-latency store, typically Redis.

## Algorithms Compared

### 1. Token Bucket
- **How it works:** Tokens are added at a constant rate up to a max capacity. Each request consumes one token.
- **Pros:** Allows short bursts of traffic, predictable memory footprint.
- **Cons:** Race conditions under high concurrency if not implemented atomically via Lua scripts.

### 2. Sliding Window Counter
- **How it works:** Keeps counters for the current and previous time windows, calculating a weighted sum based on the current timestamp offset.
- **Pros:** No memory explosion (unlike sliding window log), smooths out traffic spikes at window boundaries.
- **Cons:** Approximate accuracy (assumes uniform distribution within the previous window).

## Production Gotchas
- **Redis Hash Tagging:** In Redis Cluster, keys must be hash-tagged (e.g., `{user:123}:rate_limit`) to ensure they land on the same hash slot, allowing atomic multi-key Lua execution.
- **Fail-Open vs Fail-Closed:** If Redis goes down, do you block users or let everything through? For standard SaaS, fail-open is preferred to avoid complete outage.