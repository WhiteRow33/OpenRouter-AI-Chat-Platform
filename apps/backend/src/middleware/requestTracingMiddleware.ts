import { context, propagation, SpanKind, SpanStatusCode, trace } from "@opentelemetry/api";
import { NextFunction, Request, Response } from "express";

const tracer = trace.getTracer("http-request-middleware");

export function requestTracingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const extractedContext = propagation.extract(context.active(), req.headers);
  const spanName = `${req.method} ${req.path}`;

  tracer.startActiveSpan(
    spanName,
    {
      kind: SpanKind.SERVER,
      attributes: {
        "http.method": req.method,
        "http.route": req.route?.path || req.path,
        "http.target": req.originalUrl,
        "http.client_ip": req.ip,
        "user_agent.original": req.headers["user-agent"] || "unknown",
      },
    },
    extractedContext,
    (span) => {
      res.on("finish", () => {
        span.setAttribute("http.status_code", res.statusCode);
        if (res.statusCode >= 500) {
          span.setStatus({ code: SpanStatusCode.ERROR });
        } else {
          span.setStatus({ code: SpanStatusCode.OK });
        }
        span.end();
      });

      next();
    }
  );
}
