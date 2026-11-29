# Day 51: Distributed Transactions - Saga Pattern Overview

## The Problem
In a microservices architecture, enforcing ACID properties across multiple services is challenging. Traditional two-phase commit (2PC) is often too complex, slow, and creates tight coupling, defeating the purpose of microservices. When a business transaction spans multiple services (e.g., `Order` service, `Inventory` service, `Payment` service), a failure in one service can leave the system in an inconsistent state.

## What is Saga?
A Saga is a sequence of local transactions, where each local transaction updates data within a single service and publishes an event or sends a command to trigger the next step in the saga. If a step fails, the Saga executes compensating transactions to undo the changes made by previous local transactions, bringing the system back to a consistent state.

## Key Concepts
1.  **Local Transaction**: An ACID transaction within a single service.
2.  **Compensating Transaction**: A transaction that undoes the work performed by a preceding local transaction. It doesn't roll back but rather creates a new transaction to reverse the effect.

## Saga Orchestration vs. Choreography

### 1. Choreography
*   Each service publishes events and reacts to events published by other services.
*   No central coordinator. Services communicate directly via events.
*   **Pros**: Decoupled, simple for few steps.
*   **Cons**: Can become complex to track the overall flow, harder to debug, increased risk of circular dependencies if not careful.

### 2. Orchestration
*   A central orchestrator (Saga Coordinator) service is responsible for coordinating the saga's steps.
*   The orchestrator sends commands to participant services and processes their replies/events.
*   **Pros**: Clear separation of concerns, easier to manage complex workflows, better error handling visibility.
*   **Cons**: Potential single point of failure (mitigated by making orchestrator highly available), orchestrator can become a bottleneck if not designed carefully.

## When to Use
*   When a business transaction spans multiple services.
*   When strong consistency (ACID) is required across services, but 2PC is not feasible or desired.
*   When eventual consistency is acceptable.

## My Take
For complex sagas with many steps or critical business processes, **Orchestration is generally preferred**. It provides better visibility into the saga's state and simplifies error handling and compensation logic. Choreography is fine for simpler, event-driven flows where the sequence is less critical or involves fewer steps.
