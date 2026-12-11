import assert from 'assert';
import { createTraceContext, extractTraceContext, injectTraceContext } from './02-w3c-header-propagator';
import { als } from './04-tracing-middleware';

function runTests(): void {
  console.log('Running Tracing Context Propagation Tests...');

  const ctx = createTraceContext();
  const headers: Record<string, string> = {};
  injectTraceContext(ctx, headers);

  assert.ok(headers['traceparent'], 'Headers should contain traceparent');

  const extracted = extractTraceContext(headers);
  assert.deepStrictEqual(extracted, ctx, 'Extracted context must match original');

  als.run(ctx, () => {
    const current = als.getStore();
    assert.strictEqual(current?.traceId, ctx.traceId, 'ALS should retain traceId');
  });

  console.log('All tracing tests passed successfully.');
}

runTests();