# Outbox Table Schema

Optimized table structure for high-throughput transactional event publishing.

```sql
CREATE TABLE outbox_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_type VARCHAR(255) NOT NULL,
    aggregate_id VARCHAR(255) NOT NULL,
    event_type VARCHAR(255) NOT NULL,
    payload JSONB NOT NULL,
    processed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE
);

-- Crucial index for FOR UPDATE SKIP LOCKED poller performance
CREATE INDEX idx_outbox_unprocessed 
ON outbox_events (created_at) 
WHERE processed = FALSE;
```

## Best Practices
- Never store giant payloads. Keep event payloads strictly normalized to data changes.
- Retain processed rows for a short TTL (e.g., 7 days) before purging to prevent unbounded growth.