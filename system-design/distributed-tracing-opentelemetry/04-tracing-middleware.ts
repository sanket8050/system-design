import { AsyncLocalStorage } from 'async_hooks';
import { Request, Response, NextFunction } from 'express';
import { createTraceContext, extractTraceContext, injectTraceContext, TraceContext } from './02-w3c-header-propagator';

export const als = new AsyncLocalStorage<TraceContext>();

export function tracingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incomingHeaders = req.headers as Record<string, string>;
  let context = extractTraceContext(incomingHeaders);

  if (!context) {
    context = createTraceContext();
  }

  const responseHeaders: Record<string, string> = {};
  injectTraceContext(context, responseHeaders);
  res.setHeader('traceparent', responseHeaders['traceparent']);

  als.run(context, () => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      console.log(JSON.stringify({
        level: 'info',
        msg: 'HTTP Request Completed',
        traceId: context?.traceId,
        spanId: context?.spanId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs,
      }));
    });
    next();
  });
}