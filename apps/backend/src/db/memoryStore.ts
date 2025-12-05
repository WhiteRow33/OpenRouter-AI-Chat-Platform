import { ApiMessage } from "@shared/types/api";
import { HistoryEntry } from "@shared/types/models";
import { runWithSpanSync } from "../services/tracingUtils";

const initialTitle = "New Chat";

type SessionMap = Record<string, HistoryEntry>;

class MemoryStore {
  private sessions: SessionMap = {};

  createSession(): string {
    return runWithSpanSync(
      "memoryStore.createSession",
      (span) => {
        const id = crypto.randomUUID();
        this.sessions[id] = {
          sessionId: id,
          title: initialTitle,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messages: [],
        };
        span.setAttribute("chat.session.id", id);
        return id;
      },
      {},
      "memory-store"
    );
  }

  updateTitle(sessionId: string, title: string) {
    return runWithSpanSync(
      "memoryStore.updateTitle",
      (span) => {
        const s = this.sessions[sessionId];
        if (!s) return;
        span.setAttribute("chat.session.id", sessionId);
        s.title = title;
        s.updatedAt = new Date().toISOString();
      },
      {},
      "memory-store"
    );
  }

  getSession(id: string): HistoryEntry | null {
    return runWithSpanSync(
      "memoryStore.getSession",
      (span) => {
        span.setAttribute("chat.session.id", id);
        return this.sessions[id] || null;
      },
      {},
      "memory-store"
    );
  }

  getAllSessions(): HistoryEntry[] {
    return runWithSpanSync(
      "memoryStore.getAllSessions",
      (span) => {
        const sessions = Object.values(this.sessions).sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
        span.setAttribute("chat.sessions.count", sessions.length);
        return sessions;
      },
      {},
      "memory-store"
    );
  }

  appendMessage(sessionId: string, msg: ApiMessage) {
    return runWithSpanSync(
      "memoryStore.appendMessage",
      (span) => {
        const s = this.sessions[sessionId];
        if (!s) return;
        span.setAttribute("chat.session.id", sessionId);
        span.setAttribute("chat.message.role", msg.role);
        s.messages.push(msg);
        s.updatedAt = new Date().toISOString();
      },
      {},
      "memory-store"
    );
  }

  deleteSession(id: string) {
    return runWithSpanSync(
      "memoryStore.deleteSession",
      (span) => {
        span.setAttribute("chat.session.id", id);
        delete this.sessions[id];
      },
      {},
      "memory-store"
    );
  }

  clearAll() {
    return runWithSpanSync(
      "memoryStore.clearAll",
      () => {
        this.sessions = {};
      },
      {},
      "memory-store"
    );
  }
}

export const memoryStore = new MemoryStore();
