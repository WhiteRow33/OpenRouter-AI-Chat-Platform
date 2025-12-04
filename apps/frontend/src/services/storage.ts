import { ChatRow, MessagesByChat } from "../types/chat";
const CHATS_KEY = "chat_chats_v1";
const MSGS_KEY = "chat_messages_v1";
const UI_KEY = "chat_ui_v1";

export function loadChats(): ChatRow[] {
  try {
    return JSON.parse(localStorage.getItem(CHATS_KEY) || "[]") ?? [];
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatRow[]) {
  localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
}

export function loadMessages(): MessagesByChat {
  try {
    const raw = JSON.parse(
      localStorage.getItem(MSGS_KEY) ||
        JSON.stringify({ version: 1, messagesByChat: {} })
    );

    return raw?.messagesByChat ?? {};
  } catch {
    return {};
  }
}

export function saveMessages(messagesByChat: MessagesByChat) {
  localStorage.setItem(
    MSGS_KEY,
    JSON.stringify({ version: 1, messagesByChat })
  );
}

export function loadUI(): { activeId: string | null } {
  try {
    const raw = JSON.parse(
      localStorage.getItem(UI_KEY) ||
        JSON.stringify({ version: 1, activeId: null })
    );
    return { activeId: raw?.activeId ?? null };
  } catch {
    return { activeId: null };
  }
}

export function saveUI(activeId: string | null) {
  localStorage.setItem(
    UI_KEY,
    JSON.stringify({ version: 1, activeId })
  );
}
