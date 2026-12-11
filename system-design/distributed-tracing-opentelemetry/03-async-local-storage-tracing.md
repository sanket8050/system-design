# AsyncLocalStorage for Context Propagation

Node.js is single-threaded and asynchronous. Passing `traceId` as an explicit function argument across 50 layers of middleware and database calls is a nightmare.

## Solution: `AsyncLocalStorage`
Creates an async-safe storage mechanism that persists across `await` boundaries.

## Rules of Thumb
- Never store mutable global state in ALS.
- Always clear or rely on `run()` boundaries to prevent context leaks in connection pools.