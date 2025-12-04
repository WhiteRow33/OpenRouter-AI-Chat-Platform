/** Types for the OpenRouter AI Chat Platform */
import { ApiMessage, ChatRequest, ChatResponse } from '@shared/types/api';
import {
  HistoryEntry,
  HistoryResponse,
  Model,
  ModelsResponse,
} from '@shared/types/models';

// Re-export shared API-facing types so backend stays aligned with the frontend
export type Message = ApiMessage;
export type {
  ApiMessage,
  ChatRequest,
  ChatResponse,
  HistoryEntry,
  HistoryResponse,
  Model,
  ModelsResponse,
};

export interface OpenRouterChatRequest {
  model: string;
  messages: ApiMessage[];
}

export interface OpenRouterChatResponse {
  id: string;
  model: string;
  choices: Array<{
    message: ApiMessage;
    finish_reason: string;
  }>;
}

export interface OpenRouterModelsResponse {
  data: Array<{
    id: string;
    name: string;
    description?: string;
    context_length?: number;
    pricing?: {
      prompt: string;
      completion: string;
    };
  }>;
}
