# Handling High Lock Contention

Distributed locks are expensive. Using them around high-throughput database updates introduces severe bottlenecks and latency spikes.

## Alternatives & Optimizations

1. **Optimistic Concurrency Control (OCC)**:
   Instead of locking upfront, read data with a version column. Update only if the version hasn't changed. Fail fast or retry internally.

2. **Partitioned Locks (Striping)**:
   If locking on `user_id`, hash the ID into one of $N$ lock buckets (e.g., `lock:user_bucket:4`) to reduce collision rates.

3. **Idempotency Keys**:
   For API processing, avoid locking by enforcing deterministic idempotency tokens at the database layer using unique constraints.