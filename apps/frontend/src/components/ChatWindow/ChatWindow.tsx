import React from "react";
import sendBtn from "../../assets/send.svg";
import { ChatFooter } from "./ChatFooter";
import "./ChatWindow.css";

import type { Message } from "../../types/chat";
import type { Model } from "@shared/types/models";
import type { UiContentPart } from "@shared/types/ui";

const FALLBACK_MODEL = "amazon/nova-2-lite-v1:free";

type ModelWithMeta = Model & {
  architecture?: { modality?: string | null; input_modalities?: string[] };
  multimodal?: boolean;
};

interface ChatLayoutProps {
  activeId: string | null;
  messages: Message[];
  onSend: (text: string, model: string) => void;
  onSendImage?: (file: File, model: string) => void;
  availableModels: ModelWithMeta[];
}

export default function ChatWindow({
  activeId,
  messages,
  onSend,
  onSendImage,
  availableModels,
}: ChatLayoutProps) {
  const [input, setInput] = React.useState("");
  const [selectedModel, setSelectedModel] = React.useState(FALLBACK_MODEL);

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
    onSend(text, selectedModel || FALLBACK_MODEL);
  }, [input, selectedModel, onSend]);

  const handleSendImage = (file: File) => {
    if (!onSendImage) return;
    onSendImage(file, selectedModel || FALLBACK_MODEL);
  };

  React.useEffect(() => {
    if (availableModels.length === 0) return;
    setSelectedModel((prev) => {
      if (prev && availableModels.some((m) => m.id === prev)) return prev;
      return availableModels[0].id;
    });
  }, [availableModels]);

  const supportsImage = React.useMemo(() => {
    const model = availableModels.find((m) => m.id === selectedModel);
    if (!model) return false;
    if (model.multimodal) return true;
    const modalities = model.architecture?.input_modalities || [];
    if (modalities.includes("image")) return true;
    return (model.architecture?.modality || "").includes("image");
  }, [availableModels, selectedModel]);

  const renderContent = (content: Message["content"]) => {
    if (typeof content === "string") {
      return renderFormattedText(content);
    }

    const parts = Array.isArray(content) ? (content as UiContentPart[]) : [];

    return parts.map((part, idx) => {
      if (part.type === "text") {
        return (
          <p className="text-part" key={`text-${idx}`}>
            {part.text}
          </p>
        );
      }

      if (part.type === "image_url") {
        return (
          <img
            key={`image-${idx}`}
            src={part.image_url.url}
            alt="Uploaded"
            className="message-image"
          />
        );
      }

      return null;
    });
  };

  return (
    <div className={`main ${isComposerOnly ? "composerOnly" : ""}`}>
      <div className="model-select">
        <select
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
          disabled={availableModels.length === 0}
        >
          {availableModels.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {!isComposerOnly && (
        <div className="chats" ref={scrollRef}>
          <div className="chats-inner">
            {messages.map((m) => (
              <div key={m.id} className={`message ${m.role}`}>
                {renderContent(m.content)}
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
          handleSendImage={handleSendImage}
          isComposerOnly={isComposerOnly}
          sendBtn={sendBtn}
          supportsImage={supportsImage}
        />
        <div className="chatID">{activeId}</div>
      </div>
    </div>
  );
}

const renderFormattedText = (text: string) => {
  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul className="message-list" key={`list-${elements.length}`}>
          {listItems}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (/^[-*]\s+/.test(trimmed)) {
      const itemText = trimmed.replace(/^[-*]\s+/, "");
      listItems.push(
        <li key={`li-${idx}`}>{renderInline(itemText, `li-${idx}`)}</li>
      );
      return;
    }

    flushList();

    const headingMatch = /^(#{1,6})\s+(.*)/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      const HeadingTag = `h${Math.min(6, level)}` as keyof React.JSX.IntrinsicElements;
      elements.push(
        <HeadingTag className="message-heading" key={`h-${idx}`}>
          {renderInline(content, `h-inline-${idx}`)}
        </HeadingTag>
      );
      return;
    }
    if (trimmed === "") {
      elements.push(<br key={`br-${idx}`} />);
      return;
    }

    elements.push(
      <p className="text-part" key={`p-${idx}`}>
        {renderInline(line, `p-inline-${idx}`)}
      </p>
    );
  });

  flushList();
  return elements;
};

const renderInline = (text: string, keyBase: string): React.ReactNode[] => {
  const nodes: React.ReactNode[] = [];
  let buffer = "";

  const flush = () => {
    if (buffer) {
      nodes.push(<span key={`${keyBase}-${nodes.length}`}>{buffer}</span>);
      buffer = "";
    }
  };

  for (let i = 0; i < text.length; ) {
    if (text.startsWith("**", i)) {
      const end = text.indexOf("**", i + 2);
      if (end !== -1) {
        flush();
        const inner = text.slice(i + 2, end);
        nodes.push(
          <strong key={`${keyBase}-b-${nodes.length}`}>
            {renderInline(inner, `${keyBase}-b-${nodes.length}`)}
          </strong>
        );
        i = end + 2;
        continue;
      }
    }

    if (text[i] === "*") {
      const end = text.indexOf("*", i + 1);
      if (end !== -1) {
        flush();
        const inner = text.slice(i + 1, end);
        nodes.push(
          <em key={`${keyBase}-i-${nodes.length}`}>
            {renderInline(inner, `${keyBase}-i-${nodes.length}`)}
          </em>
        );
        i = end + 1;
        continue;
      }
    }

    buffer += text[i];
    i += 1;
  }

  flush();
  return nodes;
};
