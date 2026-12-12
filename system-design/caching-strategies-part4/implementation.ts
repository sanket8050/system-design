// Cache-Aside implementation with TTL and stampede protection

type DbFetcher<T> = (key: string) => Promise<T | null>;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class CacheAsideStore<T> {
  private cache = new Map<string, CacheEntry<T>>();
  private inflightRefreshes = new Map<string, Promise<T | null>>();
  private readonly defaultTtlMs: number;

  constructor(defaultTtlMs = 60_000) {
    this.defaultTtlMs = defaultTtlMs;
  }

  async get(key: string, fetcher: DbFetcher<T>, ttlMs?: number): Promise<T | null> {
    const entry = this.cache.get(key);
    if (entry && entry.expiresAt > Date.now()) {
      return entry.value; // cache hit
    }

    // Stampede protection: coalesce concurrent misses for the same key
    const existing = this.inflightRefreshes.get(key);
    if (existing) return existing;

    const refresh = fetcher(key).then(value => {
      if (value !== null) {
        this.cache.set(key, { value, expiresAt: Date.now() + (ttlMs ?? this.defaultTtlMs) });
      }
      this.inflightRefreshes.delete(key);
      return value;
    });

    this.inflightRefreshes.set(key, refresh);
    return refresh;
  }

  set(key: string, value: T, ttlMs?: number): void {
    this.cache.set(key, { value, expiresAt: Date.now() + (ttlMs ?? this.defaultTtlMs) });
  }

  invalidate(key: string): void {
    this.cache.delete(key);
  }

  size(): number {
    const now = Date.now();
    let count = 0;
    for (const [, entry] of this.cache) {
      if (entry.expiresAt > now) count++;
    }
    return count;
  }
}

// Test
async function runTest() {
  let dbCalls = 0;
  const db: DbFetcher<string> = async (key) => {
    dbCalls++;
    return `value-for-${key}`;
  };

  const cache = new CacheAsideStore<string>(5_000);

  const v1 = await cache.get('user:1', db);
  const v2 = await cache.get('user:1', db); // should hit cache

  console.assert(v1 === v2, 'Values must be consistent');
  console.assert(dbCalls === 1, `DB should be called once, was called ${dbCalls} times`);

  cache.invalidate('user:1');
  await cache.get('user:1', db);
  console.assert(dbCalls === 2, 'DB should be called again after invalidation');

  // Stampede protection: 5 concurrent requests for a missing key
  dbCalls = 0;
  await Promise.all(Array.from({ length: 5 }, () => cache.get('user:2', db)));
  console.assert(dbCalls === 1, `Stampede protection: DB should be called once, got ${dbCalls}`);

  console.log('Cache-aside tests passed');
}

runTest().catch(console.error);
