# Testing Distributed Rate Limiters

1. **Unit Testing with Mocks**: Use `ioredis-mock` to test Lua script integration without a real Redis instance.
2. **Concurrency Testing**: Use `Promise.all` to simulate race conditions (e.g., 50 concurrent requests when limit is 10).
3. **Clock Skew**: Ensure sliding windows depend on Redis server time (`TIME`) rather than local application server time in strict environments.