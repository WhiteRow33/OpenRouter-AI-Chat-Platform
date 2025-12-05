import {
  ApiContentPart,
  ApiMessage,
  ChatRequest,
  ChatResponse,
} from "@shared/types/api";
import {
  HistoryEntry,
  HistoryResponse,
  ModelsResponse,
} from "@shared/types/models";
import { UiContentPart, UiMessage } from "@shared/types/ui";

const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:3001";

const toApiContent = (
  content: UiMessage["content"]
): ApiMessage["content"] => {
  if (typeof content === "string") return content;
  const parts = Array.isArray(content) ? content : [];
  return parts.map(
    (part): ApiContentPart =>
      part.type === "text"
        ? { type: "text", text: part.text }
        : { type: "image_url", image_url: { ...part.image_url } }
  );
};

const toUiContent = (
  content: ApiMessage["content"]
): UiMessage["content"] => {
  if (typeof content === "string") return content;
  const parts = Array.isArray(content) ? content : [];
  return parts.map(
    (part): UiContentPart =>
      part.type === "text"
        ? { type: "text", text: part.text }
        : { type: "image_url", image_url: { ...part.image_url } }
  );
};

function uiToApiMessage(msg: UiMessage): ApiMessage {
  return {
    role: msg.role,
    content: toApiContent(msg.content),
  };
}

function apiToUiMessage(api: ApiMessage): UiMessage {
  return {
    id: crypto.randomUUID(),
    role: api.role,
    content: toUiContent(api.content),
    createdAt: new Date().toISOString(),
  };
}

class BackendClient {
  private baseUrl: string;
  private currentSessionId: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  async sendUiMessages(
    model: string,
    uiMessages: UiMessage[],
    sessionId?: string
  ): Promise<UiMessage> {
    const apiMessages = uiMessages.map(uiToApiMessage);

    if (sessionId) {
      this.currentSessionId = sessionId;
    }

    const request: ChatRequest = {
      model,
      messages: apiMessages,
      sessionId: sessionId ?? this.currentSessionId ?? undefined,
    };

    const response = await this.chat(request);

    this.currentSessionId = response.sessionId;

    return apiToUiMessage(response.message);
  }

  async chat(request: ChatRequest): Promise<ChatResponse> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Chat request failed");
    }

    return res.json();
  }

  resetSession() {
    this.currentSessionId = null;
  }

  setSession(sessionId: string | null) {
    this.currentSessionId = sessionId;
  }

  async getModels(): Promise<ModelsResponse> {
    const res = await fetch(`${this.baseUrl}/api/models`);
    if (!res.ok) throw new Error("Failed to load models");
    return res.json();
  }

  async getHistory(): Promise<HistoryResponse> {
    const res = await fetch(`${this.baseUrl}/api/history`);
    if (!res.ok) throw new Error("Failed to load history");
    return res.json();
  }

  async getSession(id: string): Promise<HistoryEntry> {
    const res = await fetch(`${this.baseUrl}/api/history/${id}`);
    if (!res.ok) throw new Error("Failed to load session");
    return res.json();
  }

  async deleteSession(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`${this.baseUrl}/api/history/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to delete session");
    return res.json();
  }

  async clearHistory(): Promise<{ success: boolean }> {
    const res = await fetch(`${this.baseUrl}/api/history`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error("Failed to clear chat history");
    return res.json();
  }

  async updateSessionTitle(
    sessionId: string,
    title: string
  ): Promise<{ success: boolean }> {
    const res = await fetch(`${this.baseUrl}/api/history/${sessionId}/title`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Failed to rename session");
    }

    return res.json();
  }
}

export const backendClient = new BackendClient();
export default BackendClient;
