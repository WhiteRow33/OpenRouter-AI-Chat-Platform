export type Role = "user" | "assistant" | "system";

export interface UiMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: string;
  status?: "pending";
}

export interface ChatRow {
  id: string;
  title: string;
  updatedAt: string;
}
