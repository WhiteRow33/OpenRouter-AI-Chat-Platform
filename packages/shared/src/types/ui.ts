export type Role = "user" | "assistant" | "system";

export type UiContentPart =
  | { type: "text"; text: string }
  | {
      type: "image_url";
      image_url: { url: string; detail?: "auto" | "low" | "high" };
    };

export interface UiMessage {
  id: string;
  role: Role;
  content: string | UiContentPart[];
  createdAt: string;
  status?: "pending";
}

export interface ChatRow {
  id: string;
  title: string;
  updatedAt: string;
}
