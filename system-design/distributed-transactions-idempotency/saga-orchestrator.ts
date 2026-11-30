// system-design/saga-orchestrator.ts
/**
 * Day 52: Basic Saga Orchestrator Example
 *
 * This example demonstrates a simplified orchestration-based Saga pattern.
 * A Saga orchestrator manages a sequence of local transactions (steps) across different services.
 * If any step fails, it executes compensating transactions to revert previous successful steps.
 *
 * In a real-world scenario, the orchestrator would interact with services via
 * message queues (e.g., Kafka, RabbitMQ) for commands and event listening,
 * and persist Saga state to a database for fault tolerance.
 */

interface SagaStep {
  name: string;
  action: () => Promise<any>; // The main operation for this step
  compensation: () => Promise<any>; // The operation to undo the action
}

interface SagaExecutionResult {
  success: boolean;
  message: string;
  failedStep?: string;
}

class SagaOrchestrator {
  private steps: SagaStep[];
  private executedSteps: SagaStep[] = [];

  constructor(steps: SagaStep[]) {
    this.steps = steps;
  }

  /**
   * Executes the saga steps sequentially.
   * If any step fails, it triggers compensation for all previously successful steps.
   */
  public async executeSaga(): Promise<SagaExecutionResult> {
    console.log(`[Saga] Starting saga with ${this.steps.length} steps.`);
    for (const step of this.steps) {
      try {
        console.log(`[Saga] Executing step: ${step.name}...`);
        await step.action();
        this.executedSteps.push(step);
        console.log(`[Saga] Step "${step.name}" completed successfully.`);
      } catch (error: any) {
        console.error(`[Saga] Step "${step.name}" failed: ${error.message}`);
        await this.compensate();
        return {
          success: false,
          message: `Saga failed at step "${step.name}". Compensation initiated.`,
          failedStep: step.name,
        };
      }
    }
    console.log('[Saga] All steps completed successfully.');
    return { success: true, message: 'Saga completed successfully.' };
  }

  /**
   * Executes compensation for all steps that were successfully executed so far, in reverse order.
   */
  private async compensate(): Promise<void> {
    console.warn('[Saga] Initiating compensation...');
    // Compensate in reverse order of execution
    for (let i = this.executedSteps.length - 1; i >= 0; i--) {
      const stepToCompensate = this.executedSteps[i];
      try {
        console.log(`[Saga] Compensating step: ${stepToCompensate.name}...`);
        await stepToCompensate.compensation();
        console.log(`[Saga] Compensation for "${stepToCompensate.name}" completed.`);
      } catch (compError: any) {
        // This is critical: if compensation fails, manual intervention might be needed.
        // In a real system, robust error handling, retries, and alerting would be here.
        console.error(
          `[Saga] CRITICAL: Compensation for "${stepToCompensate.name}" failed: ${compError.message}`
        );
      }
    }
    console.warn('[Saga] Compensation process finished.');
  }
}

// --- Example Usage: Order Processing Saga ---

// Mock Service Functions
const orderService = {
  createOrder: async (orderId: string): Promise<string> => {
    console.log(`  [Order Service] Creating order ${orderId}...`);
    // Simulate network delay or DB operation
    await new Promise((resolve) => setTimeout(resolve, 300));
    // Simulate a failure for demonstration if orderId is 'FAIL_ORDER'
    if (orderId === 'FAIL_ORDER') {
      throw new Error('Order creation failed intentionally.');
    }
    console.log(`  [Order Service] Order ${orderId} created.`);
    return `ORDER_${orderId}_CREATED`;
  },
  cancelOrder: async (orderId: string): Promise<string> => {
    console.log(`  [Order Service] Cancelling order ${orderId}...`);
    await new Promise((resolve) => setTimeout(resolve, 100));
    console.log(`  [Order Service] Order ${orderId} cancelled.`);
    return `ORDER_${orderId}_CANCELLED`;
  },
};

const inventoryService = {
  reserveItems: async (orderId: string): Promise<string> => {
    console.log(`  [Inventory Service] Reserving items for order ${orderId}...`);
    await new Promise((resolve) => setTimeout(resolve, 400));
    // Simulate a failure for demonstration if orderId is 'FAIL_INVENTORY'
    if (orderId === 'FAIL_INVENTORY') {
      throw new Error('Inventory reservation failed intentionally.');
    }
    console.log(`  [Inventory Service] Items reserved for order ${orderId}.`);
    return `INVENTORY_RESERVED_${orderId}`;
  },
  releaseItems: async (orderId: string): Promise<string> => {
    console.log(`  [Inventory Service] Releasing items for order ${orderId}...`);
    await new Promise((resolve) => setTimeout(resolve, 150));
    console.log(`  [Inventory Service] Items released for order ${orderId}.`);
    return `INVENTORY_RELEASED_${orderId}`;
  },
};

const paymentService = {
  processPayment: async (orderId: string): Promise<string> => {
    console.log(`  [Payment Service] Processing payment for order ${orderId}...`);
    await new Promise((resolve) => setTimeout(resolve, 500));
    // Simulate a failure for demonstration if orderId is 'FAIL_PAYMENT'
    if (orderId === 'FAIL_PAYMENT') {
      throw new Error('Payment processing failed intentionally.');
    }
    console.log(`  [Payment Service] Payment processed for order ${orderId}.`);
    return `PAYMENT_PROCESSED_${orderId}`;
  },
  refundPayment: async (orderId: string): Promise<string> => {
    console.log(`  [Payment Service] Refunding payment for order ${orderId}...`);
    await new Promise((resolve) => setTimeout(resolve, 200));
    console.log(`  [Payment Service] Payment refunded for order ${orderId}.`);
    return `PAYMENT_REFUNDED_${orderId}`;
  },
};

// Define the Saga steps for an Order Processing workflow
const createOrderSagaSteps = (orderId: string): SagaStep[] => [
  {
    name: 'Create Order',
    action: () => orderService.createOrder(orderId),
    compensation: () => orderService.cancelOrder(orderId),
  },
  {
    name: 'Reserve Inventory',
    action: () => inventoryService.reserveItems(orderId),
    compensation: () => inventoryService.releaseItems(orderId),
  },
  {
    name: 'Process Payment',
    action: () => paymentService.processPayment(orderId),
    compensation: () => paymentService.refundPayment(orderId),
  },
];

// --- Run Scenarios ---
async function runScenario(scenarioName: string, orderId: string) {
  console.log(`\n--- Running Scenario: ${scenarioName} (OrderID: ${orderId}) ---`);
  const orderSaga = new SagaOrchestrator(createOrderSagaSteps(orderId));
  const result = await orderSaga.executeSaga();
  console.log(`--- Scenario Result: ${JSON.stringify(result)} ---\n`);
}

(async () => {
  await runScenario('Successful Order', 'ORDER_123');
  await runScenario('Order Creation Failure', 'FAIL_ORDER');
  await runScenario('Inventory Reservation Failure', 'FAIL_INVENTORY');
  await runScenario('Payment Processing Failure', 'FAIL_PAYMENT');
})();
