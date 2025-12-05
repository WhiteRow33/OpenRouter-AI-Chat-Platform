import { Router, Request, Response } from "express";
import { SpanStatusCode } from "@opentelemetry/api";
import { ApiMessage, ChatRequest, ChatResponse } from "@shared/types/api";
import { memoryStore } from "../db/memoryStore";
import { routingService } from "../services/routingService";
import { runWithSpan } from "../services/tracingUtils";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  try {
    return await runWithSpan(
      "chat.sendMessage",
      async (span) => {
        const { model, messages, sessionId }: ChatRequest = req.body;

        span.setAttribute("chat.model", model || "unknown");
        span.setAttribute(
          "chat.request.messages.count",
          Array.isArray(messages) ? messages.length : 0
        );

        if (!model || !messages || !Array.isArray(messages)) {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: "Invalid request payload",
          });
          return res.status(400).json({
            error: "Invalid request: model and messages are required",
          });
        }

        let sid = sessionId;

        if (!sid) {
          sid = memoryStore.createSession();
        }

        span.setAttribute("chat.session.id", sid);

        const session = memoryStore.getSession(sid);
        if (!session) {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: "Session not found",
          });
          return res.status(404).json({ error: "Session not found" });
        }

        for (const msg of messages) {
          const exists = session.messages.some((m) => {
            const sameRole = m.role === msg.role;
            if (!sameRole) return false;

            if (
              typeof m.content === "string" &&
              typeof msg.content === "string"
            ) {
              return m.content === msg.content;
            }

            return JSON.stringify(m.content) === JSON.stringify(msg.content);
          });
          if (!exists) {
            memoryStore.appendMessage(sid, msg);
          }
        }

        // If no messages were provided, just return the newly created session without hitting the LLM.
        if (messages.length === 0 && session.messages.length === 0) {
          const chatResponse: ChatResponse = {
            id: sid,
            model,
            message: { role: "assistant", content: "" },
            sessionId: sid,
          };
          span.setStatus({ code: SpanStatusCode.OK });
          return res.json(chatResponse);
        }

        const fullConversation: ApiMessage[] = session.messages;

        try {
          const llmRes = await routingService.chat(model, fullConversation);

          const assistant = llmRes.choices?.[0]?.message;

          if (!assistant) {
            span.setStatus({
              code: SpanStatusCode.ERROR,
              message: "LLM returned no message",
            });
            return res.status(500).json({ error: "LLM returned no message" });
          }

          memoryStore.appendMessage(sid, assistant);

          const chatResponse: ChatResponse = {
            id: llmRes.id,
            model: llmRes.model,
            message: assistant,
            sessionId: sid,
          };

          span.setAttribute("chat.response.model", llmRes.model);
          span.setAttribute("chat.response.id", llmRes.id);
          span.setStatus({ code: SpanStatusCode.OK });

          return res.json(chatResponse);
        } catch (err) {
          console.error("Chat error (LLM unavailable):", err);
          span.recordException(err as Error);

          // Return an assistant message indicating the model is unavailable
          const assistantFallback: ApiMessage = {
            role: "assistant",
            content:
              "Sorry, the model is unavailable right now. Please try again in a moment.",
          };

          memoryStore.appendMessage(sid, assistantFallback);
          span.setAttribute("chat.response.fallback", true);

          const chatResponse: ChatResponse = {
            id: sid,
            model,
            message: assistantFallback,
            sessionId: sid,
          };

          // Treat fallback as handled error; keep status OK so tracing shows graceful degradation.
          span.setStatus({ code: SpanStatusCode.OK });
          return res.status(200).json(chatResponse);
        }
      },
      { attributes: { "http.route": "/api/chat" } },
      "chat-route",
      false
    );
  } catch (error) {
    console.error("Chat error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

export default router;
