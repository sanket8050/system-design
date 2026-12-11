# Distributed Tracing & Context Propagation

Tracing microservices is impossible without passing request context across process boundaries. W3C Trace Context is the modern standard.

## The Anatomy of a Trace
- **TraceId**: Unique ID for the entire user request lifecycle across all services.
- **SpanId**: Unique ID for a single unit of work within a service.
- **TraceFlags**: Sampling decisions (sampled vs. not sampled).

## HTTP Headers (W3C Traceparent)
`traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01`
- `00`: Version
- `4bf9...`: TraceId (32 hex chars)
- `00f0...`: Parent SpanId (16 hex chars)
- `01`: TraceFlags (01 = sampled)

## Pitfalls
- Forgetting to propagate headers in async worker queues (BullMQ/RabbitMQ).
- High cardinality span attributes causing storage explosions in Jaeger/Tempo.