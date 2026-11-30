# Day 52: Distributed Transactions - Patterns and Trade-offs

## Overview
Distributed transactions involve ensuring atomicity across multiple, independent services or databases. Achieving true ACID properties (Atomicity, Consistency, Isolation, Durability) in a distributed environment is notoriously hard due to network latency, partial failures, and the CAP theorem. We often trade strong consistency for availability and partition tolerance (AP systems), leading to eventual consistency models.

## The Challenge
*   **Atomicity:** All parts of a transaction succeed, or all fail.
*   **Consistency:** Data remains valid across services after the transaction.
*   **Isolation:** Concurrent transactions don't interfere.
*   **Durability:** Committed transactions persist.

Traditional RDBMS ACID transactions don't extend well across service boundaries.

## Common Patterns

### 1. Two-Phase Commit (2PC)
*   **How it works:** A coordinator service orchestrates the transaction.
    *   **Phase 1 (Prepare):** Coordinator asks all participants to prepare to commit. Participants lock resources and log their intention. If any participant cannot prepare, it replies negatively.
    *   **Phase 2 (Commit/Rollback):** If all participants prepared successfully, the coordinator sends a commit message. Otherwise, it sends a rollback message.
*   **Pros:** Strong consistency (ACID-like guarantees).
*   **Cons:**
    *   **Blocking:** Participants hold locks during the entire transaction, leading to high latency and potential deadlocks.
    *   **Single Point of Failure:** Coordinator failure can leave transactions in an uncertain state (heuristics required).
    *   **Scalability Bottleneck:** Coordinator can become a bottleneck.
*   **Use Case:** Less common in modern microservices; sometimes seen in enterprise systems with XA transactions between databases.

### 2. Saga Pattern
*   **How it works:** A sequence of local transactions, where each transaction updates its own database and publishes an event to trigger the next step. If a step fails, compensating transactions are executed to undo prior changes.
*   **Pros:**
    *   **Eventual Consistency:** Achieves consistency over time.
    *   **High Availability:** No global locks, services operate independently.
    *   **Scalability:** Services are decoupled.
    *   **Fault Tolerance:** Handles failures gracefully via compensation.
*   **Cons:**
    *   **Complexity:** Requires careful design of compensation logic.
    *   **Debugging:** Tracing transaction flow can be harder.
    *   **Lack of Isolation:** Intermediate states are visible.
*   **Types of Saga:**
    *   **Choreography:** Services publish events and react to events from other services. Decentralized. Good for simple workflows.
    *   **Orchestration:** A central orchestrator service (Saga Coordinator) manages the sequence of steps and triggers participants via commands/events. Good for complex workflows, easier to manage compensation.

## Opinion
For most modern distributed systems, the Saga pattern (especially Orchestration-based) is preferred over 2PC due to its superior scalability, availability, and fault tolerance, despite the increased complexity in managing eventual consistency and compensation. Choose 2PC only if strict, immediate atomicity across heterogeneous systems is an absolute, non-negotiable requirement and you can tolerate its performance and availability drawbacks.
