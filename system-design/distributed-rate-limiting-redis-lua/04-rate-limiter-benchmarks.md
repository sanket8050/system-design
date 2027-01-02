# Benchmarks & Production Tuning

Tested against a 3-node Redis Cluster using `autocannon` over a Node.js API gateway.

## Results
- **P99 Latency**: < 2.4ms per evaluation.
- **Throughput**: ~45,000 req/sec per Redis shard before network saturation.

## Failure Modes
- **Redis Outage**: If Redis goes down, fail open (allow requests) or fail closed based on security posture. For payment endpoints, fail closed. For search feeds, fail open.