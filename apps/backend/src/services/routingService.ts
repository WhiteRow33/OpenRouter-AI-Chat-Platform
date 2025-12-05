import { trace, SpanStatusCode } from "@opentelemetry/api";
import { ApiMessage } from "@shared/types/api";
import { Model } from "@shared/types/models";
import {
  OpenRouterChatResponse,
  OpenRouterModelsResponse,
} from "./openrouter-types";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1";

class RoutingService {
  private apiKey: string;
  private clientPromise: Promise<{
    chat: {
      send: (args: {
        model: string;
        messages: ApiMessage[];
        stream?: boolean;
      }) => Promise<OpenRouterChatResponse>;
    };
  }>;
  private tracer = trace.getTracer("routing-service");

  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY || "";
    if (!this.apiKey) {
      console.warn("OPENROUTER_API_KEY is not set. API calls will fail.");
    }

    const headers = {
      "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
      "X-Title": "OpenRouter AI Chat Platform",
    };

    this.clientPromise = import("@openrouter/sdk").then(
      ({ OpenRouter }: any) =>
        new OpenRouter({
          apiKey: this.apiKey,
          defaultHeaders: headers,
        } as any)
    );
  }

  async chat(
    model: string,
    messages: ApiMessage[]
  ): Promise<OpenRouterChatResponse> {
    return this.tracer.startActiveSpan("openrouter.chat", async (span) => {
      try {
        span.setAttribute("model", model);
        span.setAttribute("messages.count", messages.length);

        const client = await this.clientPromise;

        const data = (await client.chat.send({
          model,
          messages,
          stream: false,
        })) as OpenRouterChatResponse;

        span.setStatus({ code: SpanStatusCode.OK });
        return data;
      } catch (error) {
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


  async getModels(): Promise<Model[]> {
    return this.tracer.startActiveSpan("openrouter.getModels", async (span) => {
      try {
        const response = await fetch(`${OPENROUTER_API_URL}/models`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          span.setStatus({ code: SpanStatusCode.ERROR, message: errorText });
          throw new Error(
            `OpenRouter API error: ${response.status} - ${errorText}`
          );
        }

        const data = (await response.json()) as OpenRouterModelsResponse;

        span.setAttribute("models.count", data.data.length);
        span.setStatus({ code: SpanStatusCode.OK });

        return data.data.map((m) => ({
          id: m.id,
          name: m.name ?? m.id,
          description: m.description,
          context_length: m.context_length,
          pricing: m.pricing,
        }));
      } catch (error) {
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
}

export const routingService = new RoutingService();
