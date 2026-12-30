# Distributed Locks: Beyond Single-Instance Redis

When scaling out background workers or API instances, single-instance race conditions reappear across network boundaries. Standard database transactions or local mutexes fail.

## The Pitfall of Simple SETNX

Naive implementation: `SETNX lock:resource true` with a TTL.

- **Failure Mode**: If the master node running the lock crashes and fails over to a replica before the key replicates, another client can acquire the same lock, violating mutual exclusion.

## The Redlock Algorithm

Redis author Salvatore Sanfilippo proposed Redlock for multi-node deployments (typically 5 independent Redis masters):

1. Get current time in milliseconds.
2. Try acquiring the lock in all N instances sequentially, using the same key and random value (token), with a very small timeout (e.g., 5-50ms) compared to auto-release TTL.
3. Client computes time elapsed. Acquired successfully **only if** acquired in a majority ($\ge N/2 + 1$) and total time < lock validity time.
4. If valid, actual validity = initial validity - elapsed time. If failed, unlock all instances.