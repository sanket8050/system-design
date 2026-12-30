# Fencing Tokens & Clock Drift Issues

Even with Redlock, garbage collection pauses or network delays can cause a process to assume it still holds a lock after expiration.

## The Fencing Token Solution

To prevent stale clients from corrupting state:

1. The lock manager (or backing datastore) issues a monotonically increasing sequence number (fencing token) every time a lock is granted.
2. When updating storage, the client passes its fencing token.
3. The storage engine rejects writes containing a token lower than or equal to the highest token it has already processed.

## Clock Drift Reality

Redlock relies heavily on synchronized system clocks across nodes. If a server's clock jumps forward due to NTP corrections, a lock might expire prematurely, breaking safety guarantees.