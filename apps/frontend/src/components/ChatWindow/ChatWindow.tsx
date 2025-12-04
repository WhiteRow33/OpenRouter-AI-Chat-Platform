import React from "react";
import sendBtn from "../../assets/send.svg";
import { ChatFooter } from "./ChatFooter";
import "./ChatWindow.css";

import type { Message } from "../../types/chat";

interface ChatLayoutProps {
  activeId: string | null;
  messages: Message[];
  onSend: (text: string) => void;
}

export default function ChatWindow({
  activeId,
  messages,
  onSend,
}: ChatLayoutProps) {
  const [input, setInput] = React.useState("");
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  const isNearBottom = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }, []);

  const scrollToBottom = React.useCallback(
    (behavior: ScrollBehavior = "auto") => {
      const el = scrollRef.current;
      if (!el) return;
      el.scrollTo({ top: el.scrollHeight, behavior });
    },
    []
  );

  React.useEffect(() => {
    scrollToBottom("auto");
  }, [activeId, scrollToBottom]);

  React.useEffect(() => {
    if (isNearBottom()) scrollToBottom("auto");
  }, [messages.length, isNearBottom, scrollToBottom]);

  const isComposerOnly = !activeId;

  const handleSend = React.useCallback(() => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    onSend(text);
  }, [input, onSend]);

  return (
    <div className={`main ${isComposerOnly ? "composerOnly" : ""}`}>
      {!isComposerOnly && (
        <div className="chats" ref={scrollRef}>
          <div className="chats-inner">
            {messages.map((m) => (
              <div key={m.id} className={`message ${m.role}`}>
                {m.content}
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="footer">
        <ChatFooter
          input={input}
          setInput={setInput}
          handleSend={handleSend}
          isComposerOnly={isComposerOnly}
          sendBtn={sendBtn}
        />
        <div className="chatID">{activeId}</div>
      </div>
    </div>
  );
}
