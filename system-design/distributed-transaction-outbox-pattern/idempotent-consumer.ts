import { Pool } from 'pg';

export class IdempotentConsumer {
  constructor(private db: Pool) {}

  async handleEvent(
    eventId: string,
    handler: () => Promise<void>
  ): Promise<void> {
    const client = await this.db.connect();
    try {
      await client.query('BEGIN');

      const { rows } = await client.query(
        `SELECT event_id FROM processed_events WHERE event_id = $1 FOR UPDATE`,
        [eventId]
      );

      if (rows.length > 0) {
        console.log(`Duplicate event ${eventId} skipped.`);
        await client.query('COMMIT');
        return;
      }

      await handler();

      await client.query(
        `INSERT INTO processed_events (event_id, processed_at) VALUES ($1, NOW())`,
        [eventId]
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
