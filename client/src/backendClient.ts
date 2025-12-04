/**
 * Backend API Client for the OpenRouter AI Chat Platform
 * This module provides functions for the frontend to communicate with the backend API.
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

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
  createdAt: string;
  updatedAt: string;
}

export interface HistoryResponse {
  sessions: HistoryEntry[];
}

class BackendClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  /**
   * Send a chat message to the backend
   */
  async chat(request: ChatRequest): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Chat request failed');
    }

    return response.json();
  }

  /**
   * Get available models from the backend
   */
  async getModels(): Promise<ModelsResponse> {
    const response = await fetch(`${this.baseUrl}/api/models`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch models');
    }

    return response.json();
  }

  /**
   * Get all chat history sessions
   */
  async getHistory(): Promise<HistoryResponse> {
    const response = await fetch(`${this.baseUrl}/api/history`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch history');
    }

    return response.json();
  }

  /**
   * Get a specific session by ID
   */
  async getSession(sessionId: string): Promise<HistoryEntry> {
    const response = await fetch(`${this.baseUrl}/api/history/${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch session');
    }

    return response.json();
  }

  /**
   * Delete a specific session by ID
   */
  async deleteSession(sessionId: string): Promise<{ success: boolean }> {
    const response = await fetch(`${this.baseUrl}/api/history/${sessionId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete session');
    }

    return response.json();
  }

  /**
   * Clear all chat history
   */
  async clearHistory(): Promise<{ success: boolean }> {
    const response = await fetch(`${this.baseUrl}/api/history`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to clear history');
    }

    return response.json();
  }
}

// Export a default instance
export const backendClient = new BackendClient();

// Export the class for custom instantiation
export default BackendClient;
