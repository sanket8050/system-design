# Edge Middleware Integration

Placing rate limiters at the CDN/Edge layer (e.g., Cloudflare Workers, Vercel Edge Middleware) saves backend compute resources entirely.

## Key Considerations
- **Latency Budget:** Redis calls from edge regions must hit geographically distributed replicas (e.g., Redis Enterprise Active-Active or Upstash global Redis).
- **Fallback Behavior:** If Redis fails or times out, fail open (`allowed: true`) to prevent CDN outages from taking down your entire application API.