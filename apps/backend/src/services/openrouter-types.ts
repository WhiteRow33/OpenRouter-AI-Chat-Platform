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
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export interface OpenRouterModelsResponse {
  data: {
    id: string;
    name: string;
    description?: string;
    context_length?: number;
    architecture?: {
      modality?: string | null;
      input_modalities?: string[];
      output_modalities?: string[];
    };
    pricing?: {
      prompt: string;
      completion: string;
    };
  }[];
}
