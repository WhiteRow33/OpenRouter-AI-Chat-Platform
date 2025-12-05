import { ApiMessage } from "@shared/types/api";

export interface OpenRouterChatRequest {
  model: string;
  messages: ApiMessage[];
}

export interface OpenRouterChatResponse {
  id: string;
  model: string;
  choices: {
    message: ApiMessage;
  }[];
}

export interface OpenRouterModelsResponse {
  data: {
    id: string;
    name: string;
    description?: string;
    context_length?: number;
    pricing?: {
      prompt: string;
      completion: string;
    };
  }[];
}
