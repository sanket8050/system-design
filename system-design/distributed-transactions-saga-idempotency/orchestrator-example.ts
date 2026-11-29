/**
 * Day 51: Saga Pattern - Orchestrator Example
 *
 * A simplified TypeScript example of an orchestrated saga coordinator.
 * This coordinator manages an "Order Creation" saga, involving inventory and payment services.
 * It demonstrates how an orchestrator sends commands and handles success/failure.
 */

// --- Interfaces for external services ---

interface InventoryService {
  reserveItems(orderId: string, items: { productId: string; quantity: number }[]): Promise<boolean>;
  releaseItems(orderId: string): Promise<boolean>;
}

interface PaymentService {
  processPayment(orderId: string, amount: number): Promise<boolean>;
  refundPayment(orderId: string): Promise<boolean>;
}

interface OrderService {
  createOrder(order: OrderDetails): Promise<string>; // Returns orderId
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean>;
}

// --- Domain Models ---

enum OrderStatus {
  PENDING = 'PENDING',
  INVENTORY_RESERVED = 'INVENTORY_RESERVED',
  PAYMENT_PROCESSED = 'PAYMENT_PROCESSED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

interface OrderDetails {
  userId: string;
  items: { productId: string; quantity: number; price: number }[];
  totalAmount: number;
}

// --- Saga Coordinator ---

class OrderSagaCoordinator {
  constructor(
    private orderService: OrderService,
    private inventoryService: InventoryService,
    private paymentService: PaymentService,
  ) {}

  public async createOrderSaga(orderDetails: OrderDetails): Promise<{ orderId: string; status: OrderStatus }> {
    let orderId: string = '';
    let currentStatus: OrderStatus = OrderStatus.PENDING;

    try {
      // Step 1: Create Order (initial state)
      orderId = await this.orderService.createOrder(orderDetails);
      console.log(`[Saga] Order ${orderId} created as PENDING.`);
      currentStatus = OrderStatus.PENDING;

      // Step 2: Reserve Inventory
      const itemsToReserve = orderDetails.items.map(item => ({ productId: item.productId, quantity: item.quantity }));
      const inventoryReserved = await this.inventoryService.reserveItems(orderId, itemsToReserve);

      if (!inventoryReserved) {
        throw new Error('Failed to reserve inventory.');
      }
      await this.orderService.updateOrderStatus(orderId, OrderStatus.INVENTORY_RESERVED);
      console.log(`[Saga] Inventory reserved for order ${orderId}.`);
      currentStatus = OrderStatus.INVENTORY_RESERVED;

      // Step 3: Process Payment
      const paymentProcessed = await this.paymentService.processPayment(orderId, orderDetails.totalAmount);

      if (!paymentProcessed) {
        throw new Error('Failed to process payment.');
      }
      await this.orderService.updateOrderStatus(orderId, OrderStatus.PAYMENT_PROCESSED);
      console.log(`[Saga] Payment processed for order ${orderId}.`);
      currentStatus = OrderStatus.PAYMENT_PROCESSED;

      // Step 4: Finalize Order (e.g., update status to COMPLETED)
      await this.orderService.updateOrderStatus(orderId, OrderStatus.COMPLETED);
      console.log(`[Saga] Order ${orderId} completed successfully.`);
      currentStatus = OrderStatus.COMPLETED;

      return { orderId, status: currentStatus };

    } catch (error: any) {
      console.error(`[Saga] Order ${orderId || 'N/A'} failed at status ${currentStatus}. Initiating compensation. Error: ${error.message}`);
      await this.compensateSaga(orderId, currentStatus);
      return { orderId: orderId || 'N/A', status: OrderStatus.FAILED };
    }
  }

  private async compensateSaga(orderId: string, failedStatus: OrderStatus): Promise<void> {
    console.log(`[Saga] Starting compensation for order ${orderId} from status ${failedStatus}`);

    try {
      // Compensate in reverse order of successful steps
      if (failedStatus >= OrderStatus.PAYMENT_PROCESSED) {
        console.log(`[Saga] Refunding payment for order ${orderId}...`);
        await this.paymentService.refundPayment(orderId);
        console.log(`[Saga] Payment refunded for order ${orderId}.`);
      }

      if (failedStatus >= OrderStatus.INVENTORY_RESERVED) {
        console.log(`[Saga] Releasing inventory for order ${orderId}...`);
        await this.inventoryService.releaseItems(orderId);
        console.log(`[Saga] Inventory released for order ${orderId}.`);
      }

      // Finally, mark the order as cancelled/failed
      await this.orderService.updateOrderStatus(orderId, OrderStatus.CANCELLED);
      console.log(`[Saga] Order ${orderId} marked as CANCELLED.`);

    } catch (compensationError: any) {
      console.error(`[Saga] CRITICAL: Compensation failed for order ${orderId}. Manual intervention required! Error: ${compensationError.message}`);
      // At this point, the system is in an inconsistent state.
      // This requires robust monitoring and potentially manual intervention or a dedicated "dead letter saga" processing.
    }
  }
}

// --- Mock Service Implementations (for demonstration) ---

class MockOrderService implements OrderService {
  private orders: Record<string, OrderDetails & { status: OrderStatus }> = {};
  private nextOrderId = 1;

  async createOrder(order: OrderDetails): Promise<string> {
    const orderId = `ORD-${this.nextOrderId++}`;
    this.orders[orderId] = { ...order, status: OrderStatus.PENDING };
    return orderId;
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<boolean> {
    if (this.orders[orderId]) {
      this.orders[orderId].status = status;
      return true;
    }
    return false;
  }
}

class MockInventoryService implements InventoryService {
  async reserveItems(orderId: string, items: { productId: string; quantity: number }[]): Promise<boolean> {
    // Simulate async operation and potential failure
    if (Math.random() < 0.1) { // 10% chance of failure
      return false;
    }
    console.log(`[MockInventoryService] Reserved items for order ${orderId}:`, items);
    return true;
  }

  async releaseItems(orderId: string): Promise<boolean> {
    console.log(`[MockInventoryService] Released items for order ${orderId}.`);
    return true;
  }
}

class MockPaymentService implements PaymentService {
  async processPayment(orderId: string, amount: number): Promise<boolean> {
    // Simulate async operation and potential failure
    if (Math.random() < 0.2) { // 20% chance of failure
      return false;
    }
    console.log(`[MockPaymentService] Processed payment of $${amount} for order ${orderId}.`);
    return true;
  }

  async refundPayment(orderId: string): Promise<boolean> {
    console.log(`[MockPaymentService] Refunded payment for order ${orderId}.`);
    return true;
  }
}

// --- Usage Example ---

async function runSagaExample() {
  const orderService = new MockOrderService();
  const inventoryService = new MockInventoryService();
  const paymentService = new MockPaymentService();

  const sagaCoordinator = new OrderSagaCoordinator(orderService, inventoryService, paymentService);

  const orderDetails: OrderDetails = {
    userId: 'user-123',
    items: [
      { productId: 'PROD-A', quantity: 2, price: 10 },
      { productId: 'PROD-B', quantity: 1, price: 25 },
    ],
    totalAmount: 45,
  };

  console.log('\n--- Running Order Saga (Attempt 1: Success expected) ---');
  const result1 = await sagaCoordinator.createOrderSaga(orderDetails);
  console.log('Saga Result 1:', result1);

  console.log('\n--- Running Order Saga (Attempt 2: Potential Failure & Compensation) ---');
  const result2 = await sagaCoordinator.createOrderSaga(orderDetails);
  console.log('Saga Result 2:', result2);
}

// runSagaExample(); // Uncomment to run
