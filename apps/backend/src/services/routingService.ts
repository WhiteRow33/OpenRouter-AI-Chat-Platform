import { ApiMessage } from "@shared/types/api";
import { Model } from "@shared/types/models";
import {
  OpenRouterChatResponse,
  OpenRouterModelsResponse,
} from "./openrouter-types";
import { runWithSpan } from "./tracingUtils";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1";

const hasImageSupport = (architecture?: {
  modality?: string | null;
  input_modalities?: string[];
}) => {
  if (!architecture) return false;
  if (architecture.input_modalities?.includes("image")) return true;
  return (architecture.modality || "").includes("image");
};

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
    return runWithSpan(
      "openrouter.chat",
      async (span) => {
        span.setAttribute("ai.model.id", model);
        span.setAttribute("chat.messages.count", messages.length);
        span.setAttribute("peer.service", "openrouter");
        span.setAttribute("openrouter.request.stream", false);

        const client = await this.clientPromise;

        const data = (await client.chat.send({
          model,
          messages,
          stream: false,
        })) as OpenRouterChatResponse;

        const assistant = data.choices?.[0]?.message;
        if (assistant) {
          span.setAttribute("chat.response.role", assistant.role);
          span.setAttribute(
            "chat.response.tokens",
            data.usage?.completion_tokens ?? 0
          );
        }

        if (data.id) {
          span.setAttribute("openrouter.response.id", data.id);
        }

        return data;
      },
      {},
      "routing-service"
    );
  }

  async getModels(): Promise<Model[]> {
    return runWithSpan(
      "openrouter.getModels",
      async (span) => {
        span.setAttribute("peer.service", "openrouter");
        span.setAttribute("http.method", "GET");
        span.setAttribute("http.url", `${OPENROUTER_API_URL}/models`);

        const response = await fetch(`${OPENROUTER_API_URL}/models`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        });

        if (!response.ok) {
          const errorText = await response.text();
          span.setAttribute("http.status_code", response.status);
          throw new Error(
            `OpenRouter API error: ${response.status} - ${errorText}`
          );
        }

        const data = (await response.json()) as OpenRouterModelsResponse;

        span.setAttribute("openrouter.models.count", data.data.length);

        return data.data.map((m) => ({
          id: m.id,
          name: m.name ?? m.id,
          description: m.description,
          context_length: m.context_length,
          pricing: m.pricing,
          architecture: m.architecture,
          multimodal: hasImageSupport(m.architecture),
        }));
      },
      {},
      "routing-service"
    );
  }
}

export const routingService = new RoutingService();
