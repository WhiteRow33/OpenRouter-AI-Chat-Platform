import { ApiMessage } from "@shared/types/api";
import { HistoryEntry } from "@shared/types/models";

const initialTitle = "New Chat";

type SessionMap = Record<string, HistoryEntry>;

class MemoryStore {
  private sessions: SessionMap = {};

  createSession(): string {
    const id = crypto.randomUUID();
    this.sessions[id] = {
      sessionId: id,
      title: initialTitle,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [],
    };
    return id;
  }

  updateTitle(sessionId: string, title: string) {
    const s = this.sessions[sessionId];
    if (!s) return;
    s.title = title;
    s.updatedAt = new Date().toISOString();
  }

  getSession(id: string): HistoryEntry | null {
    return this.sessions[id] || null;
  }

  getAllSessions(): HistoryEntry[] {
    return Object.values(this.sessions).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  appendMessage(sessionId: string, msg: ApiMessage) {
    const s = this.sessions[sessionId];
    if (!s) return;
    s.messages.push(msg);
    s.updatedAt = new Date().toISOString();
  }

  deleteSession(id: string) {
    delete this.sessions[id];
  }

  clearAll() {
    this.sessions = {};
  }
}

export const memoryStore = new MemoryStore();
