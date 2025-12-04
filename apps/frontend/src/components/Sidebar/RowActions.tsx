import { useEffect, useRef, useState } from "react";

export interface ChatRow {
  id: string;
  title: string;
  updatedAt: string;
}

interface RowActionsProps {
  chat: ChatRow;
  onStartRename: () => void;
  onDelete: () => void;
}

export default function RowActions({ chat, onStartRename, onDelete }: RowActionsProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div
      className={`rowActions ${open ? "open" : ""}`}
      ref={menuRef}
      onClick={(e) => e.stopPropagation()}
    >
      <button className="kebab-btn" onClick={() => setOpen((o) => !o)}>
        ⋮
      </button>

      {open && (
        <div className="menu">
          <button
            className="rename"
            onClick={() => {
              onStartRename();
              setOpen(false);
            }}
          >
            Rename
          </button>
          <button
            className="delete"
            onClick={() => {
              onDelete();
              setOpen(false);
            }}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
