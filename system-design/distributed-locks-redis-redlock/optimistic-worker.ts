export async function executeWithOptimisticRetry<T>(
  operation: () => Promise<T | null>,
  maxRetries = 3,
  delayMs = 50
): Promise<T> {
  let attempts = 0;

  while (attempts < maxRetries) {
    attempts++;
    try {
      const result = await operation();
      if (result !== null) {
        return result;
      }
    } catch (err: any) {
      if (!err.message.includes('VERSION_CONFLICT')) {
        throw err;
      }
    }

    if (attempts >= maxRetries) {
      throw new Error(`Max optimistic retries (${maxRetries}) exceeded.`);
    }

    await new Promise(res => setTimeout(res, delayMs * Math.pow(2, attempts - 1)));
  }

  throw new Error('Unexpected execution flow in optimistic retry.');
}