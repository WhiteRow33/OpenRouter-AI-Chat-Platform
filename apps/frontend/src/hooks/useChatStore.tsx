import * as React from "react";
import { backendClient } from "../api/backendClient";

import { ChatRow } from "@shared/types/ui";
import { UiMessage } from "@shared/types/ui";
import { HistoryEntry } from "@shared/types/models";
import { deriveTitleFromFirstMessage } from "../components/ChatTitle";

type Store = {
  chats: ChatRow[];
  activeId: string | null;
  activeMessages: UiMessage[];

  selectChat: (id: string) => Promise<void>;
  createChat: () => Promise<void>;
  renameChat: (id: string, title: string) => Promise<void>;
  deleteChat: (id: string) => Promise<void>;
  send: (text: string) => Promise<void>;
};

const ChatContext = React.createContext<Store | null>(null);

export const ChatProvider = ({ children }: { children: React.ReactNode }) => {
  const [chats, setChats] = React.useState<ChatRow[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [activeMessages, setActiveMessages] = React.useState<UiMessage[]>([]);

  
  const selectChat = React.useCallback(async (sessionId: string) => {
    const session: HistoryEntry = await backendClient.getSession(sessionId);

    setActiveId(sessionId);
    backendClient.setSession(sessionId);

    const msgs: UiMessage[] = session.messages.map((m) => ({
      id: crypto.randomUUID(),
      role: m.role,
      content: m.content,
      createdAt: new Date().toISOString(),
    }));

    setActiveMessages(msgs);
  }, []);

  const loadHistory = React.useCallback(async () => {
    const { sessions } = await backendClient.getHistory();

    const rows: ChatRow[] = sessions.map((s) => ({
      id: s.sessionId,
      title: s.title,
      updatedAt: s.updatedAt,
    }));

    setChats(rows);

    // auto-select first session if none selected
    if (!activeId && rows.length > 0) {
      await selectChat(rows[0].id);
    }
  }, [activeId, selectChat]);


  const createChat = React.useCallback(async () => {
    const res = await backendClient.chat({
      model: "amazon/nova-2-lite-v1:free",
      messages: [],
    });

    backendClient.setSession(res.sessionId);
    await loadHistory();
    await selectChat(res.sessionId);
  }, [loadHistory, selectChat]);

  const renameChat = React.useCallback(async (id: string, title: string) => {
    await backendClient.updateSessionTitle(id, title);

    setChats((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c))
    );
  }, []);

  const deleteChat = React.useCallback(
    async (id: string) => {
      await backendClient.deleteSession(id);

      await loadHistory();

      if (activeId === id) {
        setActiveId(null);
        setActiveMessages([]);
      }
    },
    [activeId, loadHistory]
  );

  const send = React.useCallback(
    async (text: string) => {
      if (!activeId) return;

      const userMsg: UiMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      };

      setActiveMessages((prev) => [...prev, userMsg]);

      // Auto-title the chat on first user message if still default
      const chatMeta = chats.find((c) => c.id === activeId);
      const needsAutoTitle =
        chatMeta && (!chatMeta.title || chatMeta.title === "New Chat");
      if (needsAutoTitle) {
        const autoTitle = deriveTitleFromFirstMessage(text);
        await backendClient.updateSessionTitle(activeId, autoTitle);
        setChats((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, title: autoTitle } : c))
        );
      }

      // ask backend
      const reply = await backendClient.sendUiMessages(
        "amazon/nova-2-lite-v1:free",
        [...activeMessages, userMsg],
        activeId
      );

      setActiveMessages((prev) => [...prev, reply]);

      await loadHistory();
    },
    [activeId, activeMessages, loadHistory, chats]
  );

  // Load on mount
  React.useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const value: Store = {
    chats,
    activeId,
    activeMessages,

    selectChat,
    createChat,
    renameChat,
    deleteChat,
    send,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export function useChatStore() {
  const ctx = React.useContext(ChatContext);
  if (!ctx) throw new Error("useChatStore must be used inside ChatProvider");
  return ctx;
}
