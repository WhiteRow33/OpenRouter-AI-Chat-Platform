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
    selectChat,
    createChat,
    renameChat,
    deleteChat,
    send,
    sendImage,
    availableModels,
  } = useChatStore();

  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <div className={`app-layout ${collapsed ? "collapsed" : ""}`}>
      <button
        className="collapseToggle"
        onClick={() => setCollapsed((c) => !c)}
      >
        {collapsed ? "<" : ">"}
      </button>

      <Sidebar
        chats={chats}
        activeId={activeId}
        onSelectChat={selectChat}
        onCreateChat={createChat}
        onRenameChat={renameChat}
        onDeleteChat={deleteChat}
        onToggleSidebar={() => setCollapsed((c) => !c)}
      />

      <ChatWindow
        activeId={activeId}
        messages={activeMessages}
        onSend={(text, model) => send(text, model)}
        onSendImage={(file, model) => sendImage(file, model)}
        availableModels={availableModels}
      />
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
