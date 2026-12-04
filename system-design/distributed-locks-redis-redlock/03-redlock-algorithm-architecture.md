# The Redlock Algorithm

To achieve fault tolerance beyond a single Redis instance, Salvatore Sanfilippo proposed **Redlock**. It assumes N independent Redis masters (typically 5).

## Acquisition Protocol
1. Get current timestamp in milliseconds.
2. Try acquiring the lock in all N instances sequentially using the same key and random value with a small timeout (e.g., 5-50ms when TTL is 10s).
3. Calculate elapsed time: `now() - startTime`.
4. Lock is successfully acquired **only if**:
   - Acquired in a quorum (`Math.floor(N/2) + 1`).
   - Elapsed time < Lock TTL.
5. If acquired, valid validity time = `TTL - elapsed time - drift`.
6. If failed, release the lock on all instances immediately.