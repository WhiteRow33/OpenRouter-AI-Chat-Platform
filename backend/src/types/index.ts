/** Types for the OpenRouter AI Chat Platform */

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: Message[];
  sessionId?: string;
}

export interface ChatResponse {
  id: string;
  model: string;
  message: Message;
  sessionId: string;
}

export interface Model {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
}

export interface ModelsResponse {
  models: Model[];
}

export interface HistoryEntry {
  sessionId: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export interface HistoryResponse {
  sessions: HistoryEntry[];
}

export interface OpenRouterChatRequest {
  model: string;
  messages: Message[];
}

export interface OpenRouterChatResponse {
  id: string;
  model: string;
  choices: Array<{
    message: Message;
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
