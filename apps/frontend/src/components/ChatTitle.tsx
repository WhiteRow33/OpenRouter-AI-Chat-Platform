import { useEffect, useRef, useState, MouseEvent, KeyboardEvent } from "react";
import { ChatRow } from "@shared/types";

interface ChatTitleProps {
  chat: ChatRow;
  isEditing: boolean;
  startEdit: (e?: MouseEvent) => void;
  finishEdit: (newTitle: string) => void;
  cancelEdit: () => void;
}

interface DeriveOptions {
  maxWords?: number;
  maxLen?: number;
}

export function deriveTitleFromFirstMessage(
  text: string,
  { maxWords = 6, maxLen = 25 }: DeriveOptions = {}
): string {
  if (!text) return "New Chat";

  let s = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = s.split(" ").slice(0, maxWords);
  s = words.join(" ");

  if (s.length > maxLen) s = s.slice(0, maxLen - 1).trimEnd() + "...";

  if (s) s = s[0].toUpperCase() + s.slice(1);
  return s || "New Chat";
}

export default function ChatTitle({
  chat,
  isEditing,
  startEdit,
  finishEdit,
  cancelEdit,
}: ChatTitleProps) {
  const [draft, setDraft] = useState<string>(chat.title);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => setDraft(chat.title), [chat.title]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        className="titleInput"
        value={draft}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finishEdit(draft)}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          if (e.key === "Enter") finishEdit(draft);
          if (e.key === "Escape") {
            setDraft(chat.title);
            cancelEdit();
          }
        }}
      />
    );
  }

  return (
    <span
      className="title"
      onDoubleClick={(e) => startEdit(e)}
      title="Double-click to rename"
    >
      {chat.title}
    </span>
  );
}
