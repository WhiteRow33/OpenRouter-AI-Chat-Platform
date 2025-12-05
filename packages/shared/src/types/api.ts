export type ApiRole = "user" | "assistant" | "system";

export type ApiContentPart =
  | { type: "text"; text: string }
  | {
      type: "image_url";
      image_url: { url: string; detail?: "auto" | "low" | "high" };
    };

export type ApiMessageContent = string | ApiContentPart[];

export interface ApiMessage {
  role: ApiRole;
  content: ApiMessageContent;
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
