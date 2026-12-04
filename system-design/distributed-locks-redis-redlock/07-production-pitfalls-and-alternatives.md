# Production Pitfalls & Alternatives

1. **Clock Skew Dependencies**: Redlock relies heavily on synchronized clocks. If NTP steps backward or forward significantly, safety guarantees degrade.
2. **Operational Overhead**: Managing 5 independent Redis masters just for locking increases infrastructure complexity.

## When to Avoid Distributed Locks
- If your architecture can be redesigned around **Idempotency** or **Optimistic Concurrency Control (OCC)** using database version columns, always prefer that over distributed locking.
- Use distributed locks strictly for external side-effects (e.g., triggering a third-party payment webhook once) where OCC isn't feasible.