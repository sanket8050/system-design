# Distributed Rate Limiting: Sliding Window Counter

Fixed windows allow burst traffic at window boundaries (e.g., 100 reqs at 00:59 and 100 reqs at 01:01 = 200 reqs in 2 minutes).
Sliding window logs are memory-intensive. Sliding window counters combine fixed windows with weighted approximations.

## Redis + Lua Scripting
To avoid race conditions in distributed systems (GET then INCR creates a TOCTOU bug), execute rate-limit logic atomically inside Redis via Lua scripts.

## Key Metrics
- Latency overhead: < 2ms per check.
- Memory footprint: ~100 bytes per active user session.