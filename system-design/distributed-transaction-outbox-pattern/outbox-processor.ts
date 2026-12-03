import { Pool } from 'pg';
import { Kafka } from 'kafkajs';

interface OutboxEvent {
  id: string;
  aggregate_type: string;
  aggregate_id: string;
  event_type: string;
  payload: Record<string, any>;
}

export class OutboxProcessor {
  private isRunning = false;

  constructor(
    private db: Pool,
    private kafkaProducer: any,
    private batchSize = 100
  ) {}

  async start(intervalMs = 1000) {
    this.isRunning = true;
    while (this.isRunning) {
      try {
        await this.processBatch();
      } catch (err) {
        console.error('Error processing outbox batch:', err);
      }
      await new Promise((res) => setTimeout(res, intervalMs));
    }
  }

  stop() {
    this.isRunning = false;
  }

  private async processBatch() {
    const client = await this.db.connect();
    try {
      await client.query('BEGIN');

      const { rows } = await client.query<OutboxEvent>(
        `SELECT id, aggregate_type, aggregate_id, event_type, payload 
         FROM outbox_events 
         WHERE processed = false 
         ORDER BY created_at ASC 
         LIMIT $1 
         FOR UPDATE SKIP LOCKED`,
        [this.batchSize]
      );

      if (rows.length === 0) {
        await client.query('COMMIT');
        return;
      }

      const eventIds = rows.map((r) => r.id);

      for (const event of rows) {
        await this.kafkaProducer.send({
          topic: `${event.aggregate_type.toLowerCase()}-events`,
          messages: [
            {
              key: event.aggregate_id,
              value: JSON.stringify({
                eventType: event.event_type,
                payload: event.payload,
                timestamp: new Date().toISOString(),
              }),
            },
          ],
        });
      }

      await client.query(
        `UPDATE outbox_events SET processed = true, processed_at = NOW() WHERE id = ANY($1)`,
        [eventIds]
      );

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
