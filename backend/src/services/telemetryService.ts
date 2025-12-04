import { NodeSDK } from '@opentelemetry/sdk-node';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } from '@opentelemetry/semantic-conventions';

const JAEGER_ENDPOINT = process.env.JAEGER_ENDPOINT || 'http://localhost:4318/v1/traces';

/**
 * Telemetry service for OpenTelemetry tracing
 */
class TelemetryService {
  private sdk: NodeSDK | null = null;

  /**
   * Initialize OpenTelemetry SDK with Jaeger exporter
   */
  initialize(): void {
    const traceExporter = new OTLPTraceExporter({
      url: JAEGER_ENDPOINT,
    });

    this.sdk = new NodeSDK({
      resource: new Resource({
        [ATTR_SERVICE_NAME]: 'openrouter-chat-backend',
        [ATTR_SERVICE_VERSION]: '1.0.0',
      }),
      traceExporter,
      instrumentations: [getNodeAutoInstrumentations()],
    });

    this.sdk.start();
    console.log('OpenTelemetry SDK initialized with Jaeger exporter');
  }

  /**
   * Shutdown the SDK gracefully
   */
  async shutdown(): Promise<void> {
    if (this.sdk) {
      await this.sdk.shutdown();
      console.log('OpenTelemetry SDK shut down');
    }
  }
}

// Export singleton instance
export const telemetryService = new TelemetryService();
