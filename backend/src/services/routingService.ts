import {
  OpenRouterChatRequest,
  OpenRouterChatResponse,
  OpenRouterModelsResponse,
  Message,
  Model,
} from '../types';
import { trace, SpanStatusCode } from '@opentelemetry/api';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1';

/**
 * Routing service for OpenRouter API integration
 */
class RoutingService {
  private apiKey: string;
  private tracer = trace.getTracer('routing-service');

  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY || '';
    if (!this.apiKey) {
      console.warn('OPENROUTER_API_KEY is not set. API calls will fail.');
    }
  }

  /**
   * Send a chat completion request to OpenRouter
   */
  async chat(model: string, messages: Message[]): Promise<OpenRouterChatResponse> {
    return this.tracer.startActiveSpan('openrouter.chat', async (span) => {
      try {
        span.setAttribute('model', model);
        span.setAttribute('messages.count', messages.length);

        const request: OpenRouterChatRequest = {
          model,
          messages,
        };

        const response = await fetch(`${OPENROUTER_API_URL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
            'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
            'X-Title': 'OpenRouter AI Chat Platform',
          },
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          const errorText = await response.text();
          span.setStatus({ code: SpanStatusCode.ERROR, message: errorText });
          throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json() as OpenRouterChatResponse;
        span.setStatus({ code: SpanStatusCode.OK });
        return data;
      } catch (error) {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
      } finally {
        span.end();
      }
    });
  }

  /**
   * Get available models from OpenRouter
   */
  async getModels(): Promise<Model[]> {
    return this.tracer.startActiveSpan('openrouter.getModels', async (span) => {
      try {
        const response = await fetch(`${OPENROUTER_API_URL}/models`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          span.setStatus({ code: SpanStatusCode.ERROR, message: errorText });
          throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json() as OpenRouterModelsResponse;
        span.setAttribute('models.count', data.data.length);
        span.setStatus({ code: SpanStatusCode.OK });

        return data.data.map((m) => ({
          id: m.id,
          name: m.name,
          description: m.description,
          context_length: m.context_length,
          pricing: m.pricing,
        }));
      } catch (error) {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
        throw error;
      } finally {
        span.end();
      }
    });
  }
}

// Export singleton instance
export const routingService = new RoutingService();
