import * as React from "react";
import { backendClient } from "../api/backendClient";

import { ChatRow, UiMessage } from "@shared/types/ui";
import { HistoryEntry, Model } from "@shared/types/models";
import { deriveTitleFromFirstMessage } from "../components/ChatTitle";

type Store = {
  chats: ChatRow[];
  activeId: string | null;
  activeMessages: UiMessage[];
  availableModels: Model[];

  selectChat: (id: string) => Promise<void>;
  createChat: () => Promise<void>;
  renameChat: (id: string, title: string) => Promise<void>;
  deleteChat: (id: string) => Promise<void>;
  send: (text: string, model?: string) => Promise<void>;
  sendImage: (file: File, model?: string) => Promise<void>;
};

const DEFAULT_MODEL = "amazon/nova-2-lite-v1:free";

const ChatContext = React.createContext<Store | null>(null);

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const ChatProvider = ({ children }: { children: React.ReactNode }) => {
  const [chats, setChats] = React.useState<ChatRow[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [activeMessages, setActiveMessages] = React.useState<UiMessage[]>([]);
  const [availableModels, setAvailableModels] = React.useState<Model[]>([]);
  const activeIdRef = React.useRef<string | null>(null);
  const autoCreatingRef = React.useRef(false);

  React.useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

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

    if (!activeId && rows.length > 0) {
      await selectChat(rows[0].id);
    }
  }, [activeId, selectChat]);

  const loadModels = React.useCallback(async () => {
    const res = await backendClient.getModels();
    setAvailableModels(res.models);
  }, []);

  const resolveModel = React.useCallback(
    (model?: string) => model || availableModels[0]?.id || DEFAULT_MODEL,
    [availableModels]
  );

  const createChat = React.useCallback(async () => {
    const res = await backendClient.chat({
      model: resolveModel(),
      messages: [],
    });

    backendClient.setSession(res.sessionId);
    await loadHistory();
    await selectChat(res.sessionId);
  }, [loadHistory, resolveModel, selectChat]);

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
    async (text: string, model?: string) => {
      const sessionForSend = activeIdRef.current;
      if (!sessionForSend) return;

      const chosenModel = resolveModel(model);

      const userMsg: UiMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        createdAt: new Date().toISOString(),
      };

      const conversation = [...activeMessages, userMsg];

      setActiveMessages((prev) =>
        activeIdRef.current === sessionForSend ? [...prev, userMsg] : prev
      );

      const chatMeta = chats.find((c) => c.id === sessionForSend);
      const needsAutoTitle =
        chatMeta && (!chatMeta.title || chatMeta.title === "New Chat");
      if (needsAutoTitle) {
        const autoTitle = deriveTitleFromFirstMessage(text);
        await backendClient.updateSessionTitle(sessionForSend, autoTitle);
        setChats((prev) =>
          prev.map((c) =>
            c.id === sessionForSend ? { ...c, title: autoTitle } : c
          )
        );
      }

      const reply = await backendClient.sendUiMessages(
        chosenModel,
        conversation,
        sessionForSend
      );

      setActiveMessages((prev) =>
        activeIdRef.current === sessionForSend ? [...prev, reply] : prev
      );

      await loadHistory();
    },
    [activeMessages, chats, loadHistory, resolveModel]
  );

  const sendImage = React.useCallback(
    async (file: File, model?: string) => {
      const sessionForSend = activeIdRef.current;
      if (!sessionForSend) return;

      const chosenModel = resolveModel(model);
      const dataUrl = await fileToDataUrl(file);

      const userMsg: UiMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: [
          { type: "image_url", image_url: { url: dataUrl, detail: "auto" } },
        ],
        createdAt: new Date().toISOString(),
      };

      const conversation = [...activeMessages, userMsg];

      setActiveMessages((prev) =>
        activeIdRef.current === sessionForSend ? [...prev, userMsg] : prev
      );

      const chatMeta = chats.find((c) => c.id === sessionForSend);
      const needsAutoTitle =
        chatMeta && (!chatMeta.title || chatMeta.title === "New Chat");
      if (needsAutoTitle) {
        const autoTitle = file.name
          ? `Image: ${file.name}`
          : "Image upload";
        await backendClient.updateSessionTitle(sessionForSend, autoTitle);
        setChats((prev) =>
          prev.map((c) =>
            c.id === sessionForSend ? { ...c, title: autoTitle } : c
          )
        );
      }

      const reply = await backendClient.sendUiMessages(
        chosenModel,
        conversation,
        sessionForSend
      );

      setActiveMessages((prev) =>
        activeIdRef.current === sessionForSend ? [...prev, reply] : prev
      );
      await loadHistory();
    },
    [activeMessages, chats, loadHistory, resolveModel]
  );

  React.useEffect(() => {
    loadHistory().catch((err) =>
      console.error("Failed to load history", err)
    );
    loadModels().catch((err) => console.error("Failed to load models", err));
  }, [loadHistory, loadModels]);

  // Auto-select first session or create one on initial load.
  React.useEffect(() => {
    const ensureActive = async () => {
      if (activeIdRef.current) return;
      if (chats.length > 0) {
        await selectChat(chats[0].id);
        return;
      }
      if (autoCreatingRef.current) return;
      autoCreatingRef.current = true;
      try {
        await createChat();
      } finally {
        autoCreatingRef.current = false;
      }
    };
    ensureActive().catch((err) =>
      console.error("Failed to ensure active session", err)
    );
  }, [chats, selectChat, createChat]);

  const value: Store = {
    chats,
    activeId,
    activeMessages,
    availableModels,

    selectChat,
    createChat,
    renameChat,
    deleteChat,
    send,
    sendImage,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export function useChatStore() {
  const ctx = React.useContext(ChatContext);
  if (!ctx) throw new Error("useChatStore must be used inside ChatProvider");
  return ctx;
}
