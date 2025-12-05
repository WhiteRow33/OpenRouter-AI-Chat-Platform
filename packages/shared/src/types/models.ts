import { ApiMessage } from "./api";

export interface Model {
  id: string;
  name: string;
  description?: string;
  context_length?: number;
  pricing?: {
    prompt: string;
    completion: string;
  };
  architecture?: {
    modality?: string | null;
    input_modalities?: string[];
    output_modalities?: string[];
  };
  multimodal?: boolean;
}

export interface ModelsResponse {
  models: Model[];
}

export interface HistoryEntry {
  sessionId: string;
  title: string;
  messages: ApiMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface HistoryResponse {
  sessions: HistoryEntry[];
}
