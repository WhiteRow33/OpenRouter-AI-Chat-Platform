import React, { MouseEvent } from "react";
import RowActions from "./RowActions";
import ChatTitle from "../ChatTitle";
import ConfirmModal from "./ConfirmModal";
import "../../App.css";
import "./Sidebar.css";

import { ChatRow } from "@shared/types/ui";

interface SidebarProps {
  chats: ChatRow[];
  activeId: string | null;

  onSelectChat: (id: string) => Promise<void>;
  onCreateChat: () => Promise<void>;
  onRenameChat: (id: string, title: string) => Promise<void>;
  onDeleteChat: (id: string) => Promise<void>;
  onToggleSidebar: () => void;
}

export default function Sidebar({
  chats,
  activeId,
  onSelectChat,
  onCreateChat,
  onRenameChat,
  onDeleteChat,
  onToggleSidebar,
}: SidebarProps) {

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [confirmInfo, setConfirmInfo] =
    React.useState<{ id: string; title: string } | null>(null);

  const requestDelete = React.useCallback(
    (id: string) => {
      const target = chats.find((c) => c.id === id);
      setConfirmInfo({ id, title: target?.title ?? "this chat" });
    },
    [chats]
  );

  // Keyboard shortcuts
  React.useEffect(() => {
    const isTypingTarget = (el: EventTarget | null): el is HTMLElement => {
      const node = el as HTMLElement | null;
      return (
        !!node &&
        (node.tagName === "INPUT" ||
          node.tagName === "TEXTAREA" ||
          (node as any).isContentEditable)
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;

      if (e.key === "F2" && activeId) {
        setEditingId(activeId);
        return;
      }

      const isO = e.key === "o" || e.key === "O";
      if (isO && (e.ctrlKey || e.metaKey) && e.shiftKey) {
        e.preventDefault();
        onCreateChat();
        return;
      }

      if ((e.key === "Delete" || e.key === "Backspace") && activeId) {
        e.preventDefault();
        if (!editingId) requestDelete(activeId);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeId, editingId, onCreateChat, requestDelete]);

  return (
    <div className="sidebar">
      <div className="upperSide">
        <div className="upperTopSide">
          <span className="brand">Test Chat</span>
        </div>
        
        <button className="newChat" onClick={() => onCreateChat()}>
          New Chat
        </button>

        <div className="chatHistory">Chats</div>

        <div className="bottomTopSide" style={{ marginTop: "12px" }}>
          <ul className="chatList">
            {chats.map((chat) => {
              const isActive = chat.id === activeId;
              const isEditing = chat.id === editingId;

              return (
                <li
                  key={chat.id}
                  className={`chatItem ${isActive ? "active" : ""}`}
                  onClick={() => onSelectChat(chat.id)}
                >
                  <ChatTitle
                    chat={chat}
                    isEditing={isEditing}
                    startEdit={(e?: MouseEvent) => {
                      e?.stopPropagation();
                      setEditingId(chat.id);
                    }}
                    finishEdit={async (title: string) => {
                      await onRenameChat(chat.id, title.trim());
                      setEditingId(null);
                    }}
                    cancelEdit={() => setEditingId(null)}
                  />

                  <RowActions
                    chat={chat}
                    onStartRename={() => setEditingId(chat.id)}
                    onDelete={() => requestDelete(chat.id)}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="lowerSide">
        <ConfirmModal
          open={!!confirmInfo}
          title="Delete chat?"
          message={`“${confirmInfo?.title ?? ""}” will be permanently removed.`}
          confirmText="Delete"
          cancelText="Cancel"
          onConfirm={async () => {
            if (confirmInfo) await onDeleteChat(confirmInfo.id);
            setConfirmInfo(null);
          }}
          onCancel={() => setConfirmInfo(null)}
        />
      </div>
    </div>
  );
}
