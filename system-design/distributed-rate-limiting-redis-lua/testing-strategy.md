# Testing Distributed Rate Limiters

Mocking Redis in unit tests gives false confidence because Lua evaluation semantics cannot be fully replicated in JS mocks.

## Recommended Setup
1. Use `@testcontainers/redis` in integration test suites to spin up a real ephemeral Redis container.
2. Fire concurrent requests using `Promise.all` to verify race condition safety.

```ts
import { GenericContainer } from 'testcontainers';

// Spin up container, run tests against true Redis instance running Lua script
```