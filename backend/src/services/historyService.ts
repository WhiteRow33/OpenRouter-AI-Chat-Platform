import { HistoryEntry, Message } from '../types';
import { v4 as uuidv4 } from 'uuid';

/**
 * In-memory history service for managing chat sessions
 */
class HistoryService {
  private sessions: Map<string, HistoryEntry> = new Map();

  /**
   * Create a new session or get existing one
   */
  getOrCreateSession(sessionId?: string): HistoryEntry {
    if (sessionId && this.sessions.has(sessionId)) {
      return this.sessions.get(sessionId)!;
    }

    const newSessionId = sessionId || uuidv4();
    const now = new Date();
    const entry: HistoryEntry = {
      sessionId: newSessionId,
      messages: [],
      createdAt: now,
      updatedAt: now,
    };

    this.sessions.set(newSessionId, entry);
    return entry;
  }

  /**
   * Get a session by ID
   */
  getSession(sessionId: string): HistoryEntry | undefined {
    return this.sessions.get(sessionId);
  }

  /**
   * Add a message to a session
   */
  addMessage(sessionId: string, message: Message): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.messages.push(message);
      session.updatedAt = new Date();
    }
  }

  /**
   * Get all sessions
   */
  getAllSessions(): HistoryEntry[] {
    return Array.from(this.sessions.values());
  }

  /**
   * Delete a session
   */
  deleteSession(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  /**
   * Clear all sessions
   */
  clearAll(): void {
    this.sessions.clear();
  }
}

// Export singleton instance
export const historyService = new HistoryService();
