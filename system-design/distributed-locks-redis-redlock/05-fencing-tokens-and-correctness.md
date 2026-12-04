# Fencing Tokens & Safety Guarantees

Distributed locks still suffer from the **GC Pause / Thread Suspension problem**: a client acquires a lock, pauses for longer than TTL, resumes execution thinking it still holds the lock, and corrupts shared state.

## The Fencing Token Solution
To fix this completely, the resource server (e.g., storage layer) must enforce **fencing tokens**:
1. Every time a lock is granted, increment a monotonic counter (sequence number).
2. The client passes this token with every write request.
3. The data store rejects any write with a token lower than or equal to the highest token it has already processed.

Without fencing tokens, distributed locks are probabilistic, not absolute.