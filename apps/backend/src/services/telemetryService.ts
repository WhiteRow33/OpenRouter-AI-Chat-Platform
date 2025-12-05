import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { Resource } from "@opentelemetry/resources";

const JAEGER_ENDPOINT =
  process.env.JAEGER_ENDPOINT || "http://localhost:4318/v1/traces";

class TelemetryService {
  private sdk: NodeSDK | null = null;

  initialize(): void {
    const traceExporter = new OTLPTraceExporter({
      url: JAEGER_ENDPOINT,
    });

    this.sdk = new NodeSDK({
      resource: new Resource({
        "service.name": "openrouter-chat-backend",
        "service.version": "1.0.0",
      }),
      traceExporter,
      instrumentations: [getNodeAutoInstrumentations()],
    });

    this.sdk.start();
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
