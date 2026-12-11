# Instrumenting Outbound HTTP Calls

When Service A calls Service B via `fetch` or `axios`, it must inject the active `traceparent` header.

## Implementation Strategy
- Use `AsyncLocalStorage.getStore()` to grab current `TraceContext`.
- Create a child span ID for the outbound call.
- Inject headers into the outgoing fetch options.
- Record duration and error status.