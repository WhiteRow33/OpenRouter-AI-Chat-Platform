import { Span, SpanOptions, SpanStatusCode, trace } from "@opentelemetry/api";

// Helper to wrap async operations in a span and always close it.
export async function runWithSpan<T>(
  name: string,
  fn: (span: Span) => Promise<T>,
  options: SpanOptions = {},
  tracerName = "app-tracer",
  markSuccess = true
): Promise<T> {
  const tracer = trace.getTracer(tracerName);

  return tracer.startActiveSpan(name, options, async (span) => {
    try {
      const result = await fn(span);
      if (markSuccess) {
        span.setStatus({ code: SpanStatusCode.OK });
      }
      return result;
    } catch (error) {
      span.recordException(error as Error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error instanceof Error ? error.message : "Unknown error",
      });
      throw error;
    } finally {
      span.end();
    }
  });
}

// Helper for synchronous work
export function runWithSpanSync<T>(
  name: string,
  fn: (span: Span) => T,
  options: SpanOptions = {},
  tracerName = "app-tracer",
  markSuccess = true
): T {
  const tracer = trace.getTracer(tracerName);

  return tracer.startActiveSpan(name, options, (span) => {
    try {
      const result = fn(span);
      if (markSuccess) {
        span.setStatus({ code: SpanStatusCode.OK });
      }
      return result;
    } catch (error) {
      span.recordException(error as Error);
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error instanceof Error ? error.message : "Unknown error",
      });
      throw error;
    } finally {
      span.end();
    }
  });
}
