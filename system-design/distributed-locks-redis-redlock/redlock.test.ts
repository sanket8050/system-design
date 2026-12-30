import { FencingStorageGuard } from './fencing-guard';
import { executeWithOptimisticRetry } from './optimistic-worker';

async function runSanitySuite() {
  console.log('Running Fencing and Optimistic Concurrency tests...');

  const guard = new FencingStorageGuard();
  const recordId = 'account-99';

  // First write with token 1
  const r1 = guard.commitWithToken(recordId, 'ACTIVE', 1);
  console.assert(r1.success === true, 'First commit should succeed');

  // Stale write with token 1
  const r2 = guard.commitWithToken(recordId, 'SUSPENDED', 1);
  console.assert(r2.success === false, 'Stale token should be rejected');

  // Fresh write with token 2
  const r3 = guard.commitWithToken(recordId, 'SUSPENDED', 2);
  console.assert(r3.success === true, 'Higher token commit should succeed');

  // Test Optimistic Retry Wrapper
  let counter = 0;
  const finalVal = await executeWithOptimisticRetry(async () => {
    counter++;
    if (counter < 3) {
      throw new Error('VERSION_CONFLICT');
    }
    return 'success-result';
  });

  console.assert(finalVal === 'success-result', 'Optimistic retry should resolve');
  console.log('All distributed locking sanity checks passed successfully.');
}

runSanitySuite().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});