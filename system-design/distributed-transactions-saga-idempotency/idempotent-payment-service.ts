/**
 * Day 51: Saga Pattern - Idempotent Payment Service Endpoint
 *
 * This example demonstrates a simplified, idempotent payment processing
 * endpoint within a mock PaymentService. It uses an 'Idempotency-Key'
 * to ensure that duplicate requests for the same payment operation
 * are handled gracefully without double-charging.
 */

interface PaymentTransaction {
  id: string; // Unique ID for the payment transaction itself
  orderId: string;
  amount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  idempotencyKey: string; // Key used to ensure idempotency
  createdAt: Date;
  updatedAt: Date;
}

// In a real application, this would be a database or a persistent cache
const paymentRecords: Map<string, PaymentTransaction> = new Map(); // Key: idempotencyKey

class IdempotentPaymentService {
  /**
   * Processes a payment request, ensuring idempotency using an idempotencyKey.
   *
   * @param orderId The ID of the order associated with the payment.
   * @param amount The amount to be paid.
   * @param idempotencyKey A unique key provided by the client/orchestrator for this specific payment attempt.
   * @returns A Promise resolving to true if payment is processed/already processed, false on failure.
   */
  public async processPayment(orderId: string, amount: number, idempotencyKey: string): Promise<boolean> {
    console.log(`[PaymentService] Received request for order ${orderId}, amount ${amount}, idempotencyKey: ${idempotencyKey}`);

    // 1. Check if this idempotencyKey has been processed before
    if (paymentRecords.has(idempotencyKey)) {
      const existingTx = paymentRecords.get(idempotencyKey)!;
      console.log(`[PaymentService] Idempotency key ${idempotencyKey} already seen. Returning previous result.`);

      // If already completed, return success. If still pending, client might retry later.
      // For simplicity, we'll assume a completed status means success.
      return existingTx.status === 'COMPLETED';
    }

    // 2. Simulate payment processing (async operation)
    console.log(`[PaymentService] Processing new payment for order ${orderId}...`);
    const newPaymentTx: PaymentTransaction = {
      id: `PAY-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      orderId,
      amount,
      status: 'PENDING',
      idempotencyKey,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    paymentRecords.set(idempotencyKey, newPaymentTx); // Store pending state

    try {
      // Simulate external payment gateway call
      const paymentSuccessful = await this.simulateExternalPaymentGateway(amount);

      if (paymentSuccessful) {
        newPaymentTx.status = 'COMPLETED';
        newPaymentTx.updatedAt = new Date();
        paymentRecords.set(idempotencyKey, newPaymentTx); // Update to completed state
        console.log(`[PaymentService] Payment ${newPaymentTx.id} for order ${orderId} completed successfully.`);
        return true;
      } else {
        newPaymentTx.status = 'FAILED';
        newPaymentTx.updatedAt = new Date();
        paymentRecords.set(idempotencyKey, newPaymentTx); // Update to failed state
        console.error(`[PaymentService] Payment ${newPaymentTx.id} for order ${orderId} failed.`);
        return false;
      }
    } catch (error) {
      newPaymentTx.status = 'FAILED';
      newPaymentTx.updatedAt = new Date();
      paymentRecords.set(idempotencyKey, newPaymentTx); // Update to failed state
      console.error(`[PaymentService] Payment ${newPaymentTx.id} for order ${orderId} encountered an error:`, error);
      return false;
    }
  }

  /**
   * Simulates an external payment gateway call.
   * @param amount The amount to process.
   * @returns A promise resolving to true for success, false for failure.
   */
  private async simulateExternalPaymentGateway(amount: number): Promise<boolean> {
    return new Promise(resolve => {
      setTimeout(() => {
        // Simulate a 20% chance of payment failure
        const success = Math.random() > 0.2;
        resolve(success);
      }, 500 + Math.random() * 500); // 0.5 to 1 second delay
    });
  }

  // A refund function would also need to be idempotent.
  // For example, ensuring a payment is only refunded once for a given refund request ID.
  public async refundPayment(orderId: string, refundIdempotencyKey: string): Promise<boolean> {
    console.log(`[PaymentService] Attempting refund for order ${orderId}, key: ${refundIdempotencyKey}`);
    // Similar logic: check if refundIdempotencyKey exists in a refundRecords map
    // If not, proceed with refund, mark key as processed.
    // If yes, return previous refund status.
    console.log(`[PaymentService] Refund logic for ${orderId} would go here.`);
    return true; // Simulate success for now
  }
}

// --- Usage Example ---

async function runIdempotentPaymentExample() {
  const paymentService = new IdempotentPaymentService();

  const orderId = 'ORD-XYZ-456';
  const amount = 99.99;

  // Scenario 1: First request, expected to succeed
  const idempotencyKey1 = 'REQ-123-ABC';
  console.log('\n--- Scenario 1: First Payment Attempt ---');
  let result1 = await paymentService.processPayment(orderId, amount, idempotencyKey1);
  console.log(`Payment 1 result: ${result1 ? 'SUCCESS' : 'FAILED'}`);

  // Scenario 2: Duplicate request with the same idempotencyKey, should not double-charge
  console.log('\n--- Scenario 2: Duplicate Payment Attempt (same key) ---');
  let result2 = await paymentService.processPayment(orderId, amount, idempotencyKey1);
  console.log(`Payment 2 result (duplicate key): ${result2 ? 'SUCCESS' : 'FAILED'}`);
  // Expected: Should return true (or whatever the first call resulted in) without re-executing actual payment.

  // Scenario 3: Another unique request, demonstrating a potential failure and retry
  const idempotencyKey2 = 'REQ-456-DEF';
  console.log('\n--- Scenario 3: Another Payment Attempt (unique key, potential retry) ---');
  let attempt = 0;
  let success = false;
  while (!success && attempt < 3) {
    attempt++;
    console.log(`Attempt ${attempt} for key ${idempotencyKey2}`);
    success = await paymentService.processPayment(orderId, amount, idempotencyKey2);
    if (!success) {
      console.log(`Attempt ${attempt} failed. Retrying in 1 second...`);
      await new Promise(res => setTimeout(res, 1000));
    }
  }
  console.log(`Payment 3 final result: ${success ? 'SUCCESS' : 'FAILED'}`);
}

// runIdempotentPaymentExample(); // Uncomment to run
