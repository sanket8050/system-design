# Redis Cluster Constraints & Lua Scripts

When deploying the sliding window limiter to a distributed Redis Cluster, standard Lua scripts will fail with `CROSSSLOT Keys in request don't hash to the same slot` if keys span different nodes.

## The Hash Tag Solution

Redis uses curly braces `{...}` to determine the hash slot. Anything inside the braces is fed into the CRC16 algorithm.

### Bad:
```typescript
const k1 = `ratelimit:${userId}:current`;
const k2 = `ratelimit:${userId}:previous`;
// These will likely land on different shards in a Redis Cluster.
```

### Good:
```typescript
const k1 = `{ratelimit:${userId}}:current`;
const k2 = `{ratelimit:${userId}}:previous`;
// Both keys contain {ratelimit:${userId}}, forcing Redis Cluster to place them on the exact same shard.
```

## Connection Handling
Use `ioredis.Cluster` instead of single-node `IORedis` instances. Ensure proper retry strategies and connection pooling to prevent starvation under heavy load spikes.