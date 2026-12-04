# Distributed Locking Fundamentals

When scaling out application nodes, single-instance mutexes fail. We need coordination across independent machines to prevent race conditions (e.g., double-charging a user, concurrent job processing).

## The Core Challenges
1. **Network Delays**: Timeouts are unpredictable. A node holding a lock might pause (GC, disk I/O), exceeding its TTL.
2. **Clock Drifts**: System clocks are notoriously unreliable across different physical servers.
3. **Failover Edge Cases**: Master-replica replication in Redis is asynchronous. If a master fails after acquiring a lock but before replication, a replica promoted to master can hand out the same lock again.

## Redis Single-Instance Limitations
Using `SET key val NX PX 30000` works for basic setups, but if the Redis master crashes and restarts, the lock can be lost unless persistence is strictly configured (even then, disk flush delays matter).