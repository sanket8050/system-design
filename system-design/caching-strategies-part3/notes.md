# Caching Strategies

## Cache-Aside (Lazy Loading)

Application checks cache first. On a miss, loads from DB and populates cache.

```
read(key):
  if cache.has(key): return cache.get(key)
  value = db.get(key)
  cache.set(key, value, ttl)
  return value

write(key, value):
  db.set(key, value)
  cache.delete(key)  // invalidate — don't write directly
```

**Pros:** Cache only stores what's actually read. DB is always source of truth.
**Cons:** Cache miss penalty (read from DB + write to cache). Stale data window possible.

## Write-Through

Every write goes to cache AND DB synchronously.

```
write(key, value):
  cache.set(key, value)
  db.set(key, value)
```

**Pros:** Cache is always fresh. Reads are fast.
**Cons:** Write latency is higher. Cache may hold rarely-read data (wasted space).

## Write-Behind (Write-Back)

Write to cache immediately; asynchronously flush to DB.

```
write(key, value):
  cache.set(key, value, dirty=true)
  // Background worker flushes dirty keys to DB periodically
```

**Pros:** Extremely fast writes. DB load reduced.
**Cons:** Data loss risk if cache fails before flush. Complexity of dirty-key tracking.

## Read-Through

Cache itself is responsible for loading from DB on a miss (not the application).
Useful with managed caches (e.g. Redis with read-through plugins).

## Cache Eviction Policies

| Policy | Evicts | Best For |
|--------|--------|----------|
| LRU | Least recently used | General purpose |
| LFU | Least frequently used | Popularity-skewed workloads |
| FIFO | Oldest inserted | Simple, predictable |
| TTL | Expired entries | Time-sensitive data |

## Cache Stampede / Thundering Herd

When a hot key expires, hundreds of requests simultaneously miss the cache and hit the DB.

**Fix:** Probabilistic early expiration (PER) or locking (only one request refreshes, others wait).
