import * as React from "react";
import {
  ChatRow,
  MessagesByChat,
  Message,
  ApiMessage,
} from "../types/chat";
import {
  loadChats,
  loadMessages,
  loadUI,
  saveChats,
  saveMessages,
  saveUI,
} from "../services/storage";
import { newId, now } from "../utils/id";
import { sendMsgToOpenAI } from "../services/openai"; // ToDO replace with backendClient
import { deriveTitleFromFirstMessage } from "../utils/ChatTitle";

type Store = {
  chats: ChatRow[];
  messagesByChat: MessagesByChat;
  activeId: string | null;

  createChat: (title?: string) => string;
  renameChat: (id: string, newTitle: string) => void;
  deleteChat: (id: string) => void;
  selectChat: (id: string) => void;

  send: (text: string) => Promise<void>;
  activeMessages: Message[];
};

const ChatContext = React.createContext<Store | null>(null);

const sortByUpdated = (list: ChatRow[]): ChatRow[] =>
  [...list].sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : -1));

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [chats, setChats] = React.useState<ChatRow[]>(() =>
    sortByUpdated(loadChats())
  );

  const [messagesByChat, setMessagesByChat] =
    React.useState<MessagesByChat>(() => loadMessages());

  const [activeId, setActiveId] = React.useState<string | null>(() => {
    const loadedChats = sortByUpdated(loadChats());
    const savedActiveId = loadUI().activeId;

    if (savedActiveId && loadedChats.some((c) => c.id === savedActiveId))
      return savedActiveId;

    return loadedChats.length > 0 ? loadedChats[0].id : null;
  });

  // Persistence
  React.useEffect(() => saveChats(chats), [chats]);
  React.useEffect(() => saveMessages(messagesByChat), [messagesByChat]);
  React.useEffect(() => saveUI(activeId), [activeId]);

  // refs for send()
  const chatsRef = React.useRef(chats);
  const msgsRef = React.useRef(messagesByChat);

  React.useEffect(() => {
    chatsRef.current = chats;
  }, [chats]);

  React.useEffect(() => {
    msgsRef.current = messagesByChat;
  }, [messagesByChat]);

  // CRUD operations
  const createChat = React.useCallback((title = "New Chat") => {
    const chat: ChatRow = { id: newId(), title, updatedAt: now() };

    setChats((prev) => sortByUpdated([chat, ...prev]));
    setMessagesByChat((prev) =>
      prev[chat.id] ? prev : { ...prev, [chat.id]: [] }
    );
    setActiveId(chat.id);

    return chat.id;
  }, []);

  const renameChat = React.useCallback((id: string, newTitle: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, title: newTitle || "Untitled", updatedAt: now() } : c
      )
    );
  }, []);

  const deleteChat = React.useCallback((id: string) => {
    setChats((prevChats) => {
      const remaining = prevChats.filter((c) => c.id !== id);

      setActiveId((prevActive) =>
        prevActive === id ? remaining[0]?.id ?? null : prevActive
      );

      return remaining;
    });

    setMessagesByChat((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const selectChat = React.useCallback((id: string) => setActiveId(id), []);

  const send = React.useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;

      let chatId = activeId;

      if (!chatId) chatId = createChat(clean.slice(0, 40) || "New Chat");
      if (!chatId) return;

      const currentMessages = msgsRef.current[chatId] ?? [];
      const isFirstMessage = currentMessages.length === 0;

      if (isFirstMessage) {
        renameChat(chatId, deriveTitleFromFirstMessage(clean));
      }

      const userMsg: Message = {
        id: newId(),
        role: "user",
        content: clean,
        createdAt: now(),
      };

      const placeholderId = newId();
      const assistantPending: Message = {
        id: placeholderId,
        role: "assistant",
        content: "Thinking...",
        status: "pending",
        createdAt: now(),
      };

      // display messages immediately
      setMessagesByChat((prev) => ({
        ...prev,
        [chatId!]: [...(prev[chatId!] ?? []), userMsg, assistantPending],
      }));

      // Prepare API-style history
      const apiHistory: ApiMessage[] = [
        ...currentMessages.map((m): ApiMessage => ({
          role: (m.role === "user" || m.role === "assistant" || m.role === "system"
            ? m.role
            : "system") as ApiMessage["role"],
          content: m.content,
        })),
        { role: "user", content: clean },
      ];
      try {
        // TODO: Replace sendMsgToOpenAI with backendClient.chat()
        const { text: reply } = await sendMsgToOpenAI(apiHistory);

        setMessagesByChat((prev) => {
          const msgs = prev[chatId!];
          const next = [...msgs];
          const idx = next.findIndex((m) => m.id === placeholderId);

          if (idx !== -1) {
            next[idx] = {
              id: placeholderId,
              role: "assistant",
              content: reply ?? "",
              createdAt: now(),
            };
          }
          return { ...prev, [chatId!]: next };
        });

        // update chat timestamp
        setChats((prev) =>
          sortByUpdated(
            prev.map((c) => (c.id === chatId ? { ...c, updatedAt: now() } : c))
          )
        );
      } catch (e) {
        console.error(e);

        setMessagesByChat((prev) => {
          const msgs = prev[chatId!];
          const next = [...msgs];
          const idx = next.findIndex((m) => m.id === placeholderId);

          if (idx !== -1) {
            next[idx] = {
              id: placeholderId,
              role: "assistant",
              content: "Sorry, something went wrong.",
              createdAt: now(),
            };
          }
          return { ...prev, [chatId!]: next };
        });
      }
    },
    [activeId, createChat, renameChat]
  );

  // Derived state
  const activeMessages = activeId ? messagesByChat[activeId] ?? [] : [];

  const value: Store = {
    chats,
    messagesByChat,
    activeId,
    createChat,
    renameChat,
    deleteChat,
    selectChat,
    send,
    activeMessages,
  };

  return (
    <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
  );
};

export function useChatStore() {
  const ctx = React.useContext(ChatContext);
  if (!ctx) throw new Error("useChatStore must be used within ChatProvider");
  return ctx;
}
