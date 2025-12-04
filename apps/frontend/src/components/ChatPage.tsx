"use client";

import * as React from "react";
import ChatWindow from "./ChatWindow/ChatWindow";
import Sidebar from "./Sidebar/Sidebar";
import { ChatProvider, useChatStore } from "../hooks/useChatStore";

function ChatContent() {
  const {
    chats,
    activeId,
    activeMessages,
    messagesByChat,
    selectChat,
    createChat,
    renameChat,
    deleteChat,
    send,
  } = useChatStore();

  const [collapsed, setCollapsed] = React.useState(false);

  const downloadBackup = React.useCallback(() => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      ui: { activeId },
      chats,
      messagesByChat,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "chat_backup.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [activeId, chats, messagesByChat]);

  return (
    <div className={`app-layout ${collapsed ? "collapsed" : ""}`}>
      <button 
        className="collapseToggle"
        onClick={() => setCollapsed(c => !c)}
      >
        {collapsed ? "›" : "‹"}
      </button>

      <Sidebar
        chats={chats}
        activeId={activeId}
        onSelectChat={selectChat}
        onCreateChat={createChat}
        onRenameChat={renameChat}
        onDeleteChat={deleteChat}
        onDownloadBackup={downloadBackup}
        onToggleSidebar={() => setCollapsed(c => !c)}
      />
      <ChatWindow activeId={activeId} messages={activeMessages} onSend={send} />
    </div>
  );
}

export default function ChatPage() {
  return (
    <ChatProvider>
      <ChatContent />
    </ChatProvider>
  );
}
