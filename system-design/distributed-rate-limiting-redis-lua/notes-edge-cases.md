# Rate Limiter Edge Cases & Production Pitfalls

## 1. Clock Drift across Redis Nodes
In a Redis Cluster, nodes might experience slight clock drift (`SYS_TIME`). Since we pass `now = Date.now()` from the application server rather than using Redis `TIME`, drift between app instances can cause minor discrepancies, but avoids Redis master-replica time inconsistencies.

## 2. Memory Bloat on High-Cardinality Keys
Using User IDs or IP addresses as keys creates millions of ZSETs.
- **Mitigation**: Ensure strict TTLs (`EXPIRE` command in Lua script) so stale windows automatically drop.
- **Fallback**: Fallback to Token Bucket in memory if Redis experiences latency spikes, failing open rather than failing requests outright.