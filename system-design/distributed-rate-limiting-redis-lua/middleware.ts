import { NextRequest, NextResponse } from 'next/server';
import { DistributedRateLimiter } from './rate-limiter';
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
const limiter = new DistributedRateLimiter(redis);

export async function middleware(req: NextRequest) {
  const ip = req.headers.ip || req.ip || '127.0.0.1';
  const path = req.nextUrl.pathname;

  if (!path.startsWith('/api/')) {
    return NextResponse.next();
  }

  try {
    // 100 requests per 60 seconds
    const { allowed, remaining, resetAfterSeconds } = await limiter.checkLimit(
      String(ip),
      100,
      60000
    );

    const headers = new Headers();
    headers.set('X-RateLimit-Limit', '100');
    headers.set('X-RateLimit-Remaining', String(remaining));

    if (!allowed) {
      return new NextResponse(JSON.stringify({ error: 'Too Many Requests' }), {
        status: 429,
        headers,
      });
    }

    const res = NextResponse.next();
    res.headers.set('X-RateLimit-Limit', '100');
    res.headers.set('X-RateLimit-Remaining', String(remaining));
    return res;
  } catch (err) {
    // Fail open if Redis drops
    console.error('Rate limiter failed:', err);
    return NextResponse.next();
  }
}

export const config = {
  matcher: '/api/:path*',
};