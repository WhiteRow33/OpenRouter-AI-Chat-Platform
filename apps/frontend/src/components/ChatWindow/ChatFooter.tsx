import React, { useEffect, useRef } from "react";

type ChatFooterProps = {
  input: string;
  setInput: (v: string) => void;
  handleSend: () => void;
  handleSendImage?: (file: File) => void;
  isComposerOnly?: boolean;
  sendBtn: string;
  supportsImage: boolean;
};

export function ChatFooter({
  input,
  setInput,
  handleSend,
  handleSendImage,
  isComposerOnly = false,
  sendBtn,
  supportsImage,
}: ChatFooterProps) {
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);

  const autoGrow = (el: HTMLTextAreaElement) => {
    const MAX = 60;
    el.style.height = "auto";
    const next = Math.min(el.scrollHeight, MAX);
    el.style.height = next + "px";
    el.style.overflowY = el.scrollHeight > MAX ? "auto" : "hidden";
  };

  useEffect(() => {
    if (taRef.current) autoGrow(taRef.current);
  }, [input]);

  useEffect(() => {
    if (!footerRef.current) return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => {
      const h = footerRef.current?.offsetHeight || 0;
      root.style.setProperty("--composer-h", `${h}px`);
    });
    ro.observe(footerRef.current);
    return () => ro.disconnect();
  }, []);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && handleSendImage) {
      handleSendImage(file);
    }
    e.target.value = "";
  };

  return (
    <div className={`chatFooter ${isComposerOnly ? "centered" : ""}`} ref={footerRef}>
      <div className="chatComposer">
        <textarea
          ref={taRef}
          placeholder={isComposerOnly ? "Start a new chat" : "Send a message"}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            autoGrow(e.currentTarget);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          rows={1}
        />

        {supportsImage && (
          <label className="image-upload-btn">
            +
            <input
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFile}
            />
          </label>
        )}

        <button className="send" onClick={handleSend} aria-label="Send message">
          <img src={sendBtn} alt="Send" />
        </button>
      </div>
    </div>
  );
}
