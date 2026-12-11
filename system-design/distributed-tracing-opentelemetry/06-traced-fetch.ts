import { als } from './04-tracing-middleware';
import { createChildSpan, injectTraceContext } from './02-w3c-header-propagator';

export async function tracedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const parentContext = als.getStore();
  const spanContext = parentContext ? createChildSpan(parentContext) : null;

  const headers = new Headers(options.headers || {});

  if (spanContext) {
    const headerObj: Record<string, string> = {};
    injectTraceContext(spanContext, headerObj);
    headers.set('traceparent', headerObj['traceparent']);
  }

  const start = process.hrtime.bigint();
  try {
    const response = await fetch(url, { ...options, headers });
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(JSON.stringify({
      level: 'debug',
      msg: 'Outbound HTTP Completed',
      traceId: spanContext?.traceId,
      spanId: spanContext?.spanId,
      url,
      status: response.status,
      durationMs,
    }));
    return response;
  } catch (error) {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.error(JSON.stringify({
      level: 'error',
      msg: 'Outbound HTTP Failed',
      traceId: spanContext?.traceId,
      spanId: spanContext?.spanId,
      url,
      error: (error as Error).message,
      durationMs,
    }));
    throw error;
  }
}