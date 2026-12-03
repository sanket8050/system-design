# Transactional Outbox Pattern

Dual-write problem: Updating a PostgreSQL record and publishing an event to Kafka in the same user request without distributed transactions (2PC).

## The Failure Mode
1. DB commit succeeds.
2. Network partition drops Kafka publish.
3. State is drifted; downstream microservices never know about the change.

## Solution: The Outbox
1. Write business entity and outbox event in the *same* database transaction.
2. A background poller (CDC or tailing worker) reads unpublished outbox rows, pushes to message broker, and marks them processed.

## Trade-offs
- At-least-once delivery (downstream must be idempotent).
- Polling latency vs. DB CPU load (prefer logical replication/Debezium for scale).