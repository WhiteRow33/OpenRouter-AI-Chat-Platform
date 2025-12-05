import { diag, DiagConsoleLogger, DiagLogLevel } from "@opentelemetry/api";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { W3CTraceContextPropagator } from "@opentelemetry/core";
import { Resource } from "@opentelemetry/resources";
import { NodeSDK } from "@opentelemetry/sdk-node";
import {
  SEMRESATTRS_DEPLOYMENT_ENVIRONMENT,
  SEMRESATTRS_SERVICE_NAME,
  SEMRESATTRS_SERVICE_VERSION,
} from "@opentelemetry/semantic-conventions";

const JAEGER_ENDPOINT =
  process.env.JAEGER_ENDPOINT || "http://localhost:4318/v1/traces";

const SERVICE_NAME =
  process.env.OTEL_SERVICE_NAME || "openrouter-chat-backend";

// Enable debug logging when needed without changing code.
if (process.env.OTEL_LOG_LEVEL === "debug") {
  diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.DEBUG);
}

class TelemetryService {
  private sdk: NodeSDK | null = null;

  async initialize(): Promise<void> {
    if (this.sdk) {
      return;
    }

    const traceExporter = new OTLPTraceExporter({
      // Jaeger’s OTLP/HTTP receiver; keeps traffic local.
      url: JAEGER_ENDPOINT,
    });

    this.sdk = new NodeSDK({
      // AsyncLocalStorage keeps context propagation correct across async/await.
      contextManager: new AsyncLocalStorageContextManager(),
      // Explicitly set W3C propagation so upstream/downstream services can join traces.
      textMapPropagator: new W3CTraceContextPropagator(),
      resource: new Resource({
        [SEMRESATTRS_SERVICE_NAME]: SERVICE_NAME,
        [SEMRESATTRS_SERVICE_VERSION]: process.env.npm_package_version || "1.0.0",
        [SEMRESATTRS_DEPLOYMENT_ENVIRONMENT]:
          process.env.NODE_ENV || "development",
      }),
      traceExporter,
      instrumentations: [
        getNodeAutoInstrumentations({
          "@opentelemetry/instrumentation-express": { enabled: true },
          "@opentelemetry/instrumentation-http": {
          },
        }),
      ],
    });

    await this.sdk.start();
    console.log("OpenTelemetry SDK initialized with Jaeger exporter");
  }

  async shutdown(): Promise<void> {
    if (this.sdk) {
      await this.sdk.shutdown();
      console.log("OpenTelemetry SDK shut down");
    }
  }
}

export const telemetryService = new TelemetryService();
