export type ApiRole = "user" | "assistant" | "system";

export interface ApiMessage {
  role: ApiRole;
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ApiMessage[];
  sessionId?: string;
}

export interface ChatResponse {
  id: string;
  model: string;
  message: ApiMessage;
  sessionId: string;
}
