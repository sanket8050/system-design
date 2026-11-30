// system-design/idempotency-middleware.ts
/**
 * Day 52: Idempotency Key Middleware for Express.js
 *
 * This middleware demonstrates how to implement idempotency using client-generated
 * idempotency keys (e.g., UUIDs) sent in the 'X-Idempotency-Key' header.
 *
 * It simulates storing request states and results in an in-memory cache.
 * In a production environment, you would use a persistent, distributed store like Redis
 * to ensure state is shared across multiple API instances and persists across restarts.
 *
 * Key states:
 * - PENDING: Request is currently being processed.
 * - COMPLETED: Request has been successfully processed, result is stored.
 * - FAILED: Request failed, result (error) is stored.
 */

import { Request, Response, NextFunction } from 'express';

// In a real application, this would be a distributed cache like Redis
// and would store more details like the original request body, headers, and response.
interface IdempotencyRecord {
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  response?: {
    statusCode: number;
    headers: Record<string, string | string[] | undefined>;
    body: any;
  };
  error?: any;
  createdAt: number;
  expiresAt: number; // For cleanup
}

// Simple in-memory cache for demonstration.
// In production, use Redis or similar.
const idempotencyCache = new Map<string, IdempotencyRecord>();
const IDEMPOTENCY_EXPIRATION_MS = 60 * 60 * 1000; // 1 hour for demonstration

/**
 * Express middleware to enforce idempotency using X-Idempotency-Key header.
 * Designed for POST and non-idempotent PUT requests.
 */
export const idempotencyMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const idempotencyKey = req.headers['x-idempotency-key'] as string;

  if (!idempotencyKey) {
    // If no idempotency key is provided, proceed normally.
    // This assumes not all endpoints require idempotency, or it's handled differently.
    // For critical operations, you might want to return 400 if key is missing.
    return next();
  }

  console.log(`[Idempotency] Request with key: ${idempotencyKey}`);

  const existingRecord = idempotencyCache.get(idempotencyKey);

  if (existingRecord) {
    // Clean up expired records (simple check, more robust in real-world)
    if (existingRecord.expiresAt < Date.now()) {
      idempotencyCache.delete(idempotencyKey);
      console.log(`[Idempotency] Expired record for ${idempotencyKey} cleaned.`);
      // Treat as new request if expired
    } else if (existingRecord.status === 'PENDING') {
      console.log(`[Idempotency] Key ${idempotencyKey} is PENDING. Returning 409 Conflict.`);
      return res.status(409).json({
        error: 'Conflict',
        message: 'A request with this idempotency key is already in progress.',
      });
    } else if (existingRecord.status === 'COMPLETED') {
      console.log(`[Idempotency] Key ${idempotencyKey} is COMPLETED. Returning stored result.`);
      // Replay the original response
      if (existingRecord.response) {
        Object.keys(existingRecord.response.headers).forEach((headerName) => {
          const headerValue = existingRecord.response?.headers[headerName];
          if (headerValue !== undefined) {
            res.setHeader(headerName, headerValue);
          }
        });
        return res.status(existingRecord.response.statusCode).send(existingRecord.response.body);
      }
      // Fallback if response wasn't fully stored (e.g., just status code)
      return res.status(200).json({
        message: 'Request already processed successfully.',
        idempotencyKey,
      });
    } else if (existingRecord.status === 'FAILED') {
      console.log(`[Idempotency] Key ${idempotencyKey} is FAILED. Returning stored error.`);
      // Replay the original error response
      return res.status(500).json({
        error: 'Previous request with this key failed.',
        details: existingRecord.error,
        idempotencyKey,
      });
    }
  }

  // If no existing record or it's expired, mark as PENDING and proceed with business logic
  console.log(`[Idempotency] New key ${idempotencyKey}. Marking as PENDING.`);
  idempotencyCache.set(idempotencyKey, {
    status: 'PENDING',
    createdAt: Date.now(),
    expiresAt: Date.now() + IDEMPOTENCY_EXPIRATION_MS,
  });

  // Override res.send, res.json, and res.end to capture the response
  const originalSend = res.send;
  const originalJson = res.json;
  const originalEnd = res.end;

  let responseBody: any;
  let responseHeaders: Record<string, string | string[] | undefined> = {};
  let responseStatusCode: number = 200;

  res.send = function (body?: any) {
    responseBody = body;
    responseStatusCode = res.statusCode;
    responseHeaders = res.getHeaders();
    return originalSend.apply(res, arguments as any);
  };

  res.json = function (body?: any) {
    responseBody = body;
    responseStatusCode = res.statusCode;
    responseHeaders = res.getHeaders();
    return originalJson.apply(res, arguments as any);
  };

  res.end = function (chunk?: any, encoding?: BufferEncoding | undefined, callback?: (() => void) | undefined) {
    if (responseBody === undefined && chunk) { // If send/json wasn't called, but end has content
      responseBody = chunk.toString(encoding || 'utf8');
    }
    responseStatusCode = res.statusCode;
    responseHeaders = res.getHeaders();
    return originalEnd.apply(res, arguments as any);
  };

  // Proceed to the actual route handler
  next();

  // After the route handler has completed (or thrown an error)
  // NOTE: In a robust production system, this update to the cache should ideally happen
  // *after* the response has been fully sent to the client, using a mechanism like
  // Express's `on-finished` or similar, to ensure the outcome is truly final.
  // For this simplified example, we update the record immediately after `next()` returns.
  const updateRecord = idempotencyCache.get(idempotencyKey);
  if (updateRecord && updateRecord.status === 'PENDING') {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      console.log(`[Idempotency] Key ${idempotencyKey} COMPLETED with status ${res.statusCode}.`);
      idempotencyCache.set(idempotencyKey, {
        ...updateRecord,
        status: 'COMPLETED',
        response: {
          statusCode: responseStatusCode,
          headers: responseHeaders,
          body: responseBody,
        },
      });
    } else {
      console.error(`[Idempotency] Key ${idempotencyKey} FAILED with status ${res.statusCode}.`);
      idempotencyCache.set(idempotencyKey, {
        ...updateRecord,
        status: 'FAILED',
        error: responseBody || { message: 'Unknown error' },
      });
    }
  }
};

// --- Example Usage (Conceptual with Express) ---
/*
import express from 'express';
const app = express();
app.use(express.json());

app.post('/api/orders', idempotencyMiddleware, async (req, res) => {
  const { productId, quantity } = req.body;
  const idempotencyKey = req.headers['x-idempotency-key'] as string;

  console.log(`[API] Processing order for product ${productId} with key ${idempotencyKey}`);

  // Simulate business logic
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Simulate success or failure
  if (productId === 'FAIL_PRODUCT') {
    return res.status(400).json({ message: 'Invalid product ID', idempotencyKey });
  }

  const orderId = `ORD-${Math.random().toString(36).substr(2, 9)}`;
  res.status(201).json({ message: 'Order created successfully', orderId, idempotencyKey });
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
  console.log('Test with:');
  console.log('curl -X POST -H "Content-Type: application/json" -H "X-Idempotency-Key: abc-123" -d \'{"productId": "P1", "quantity": 2}\' http://localhost:3000/api/orders');
  console.log('curl -X POST -H "Content-Type: application/json" -H "X-Idempotency-Key: abc-124" -d \'{"productId": "FAIL_PRODUCT", "quantity": 1}\' http://localhost:3000/api/orders');
});
*/
