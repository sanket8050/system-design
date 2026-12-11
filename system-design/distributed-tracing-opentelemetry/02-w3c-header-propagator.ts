import { randomBytes } from 'crypto';

export interface TraceContext {
  traceId: string;
  spanId: string;
  traceFlags: string;
}

export function createTraceContext(): TraceContext {
  return {
    traceId: randomBytes(16).toString('hex'),
    spanId: randomBytes(8).toString('hex'),
    traceFlags: '01',
  };
}

export function injectTraceContext(context: TraceContext, headers: Record<string, string>): void {
  headers['traceparent'] = `00-${context.traceId}-${context.spanId}-${context.traceFlags}`;
}

export function extractTraceContext(headers: Record<string, string>): TraceContext | null {
  const traceparent = headers['traceparent'] || headers['Traceparent'];
  if (!traceparent) return null;

  const parts = traceparent.split('-');
  if (parts.length !== 4) return null;

  return {
    traceId: parts[1],
    spanId: parts[2],
    traceFlags: parts[3],
  };
}

export function createChildSpan(parentContext: TraceContext): TraceContext {
  return {
    traceId: parentContext.traceId,
    spanId: randomBytes(8).toString('hex'),
    traceFlags: parentContext.traceFlags,
  };
}