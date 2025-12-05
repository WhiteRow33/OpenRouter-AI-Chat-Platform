import { Router, Request, Response } from "express";
import { routingService } from "../services/routingService";
import { ChatRequest, ChatResponse, ApiMessage } from "@shared/types/api";
import { memoryStore } from "../db/memoryStore";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  try {
    const { model, messages, sessionId }: ChatRequest = req.body;

    if (!model || !messages || !Array.isArray(messages)) {
      return res.status(400).json({
        error: "Invalid request: model and messages are required",
      });
    }

    let sid = sessionId;

    if (!sid) {
      sid = memoryStore.createSession(); 
    }

    const session = memoryStore.getSession(sid);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    for (const msg of messages) {
      const exists = session.messages.some(
        (m) => m.content === msg.content && m.role === msg.role
      );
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
      return res.json(chatResponse);
    }

    const fullConversation: ApiMessage[] = session.messages;

    try {
      const llmRes = await routingService.chat(model, fullConversation);

      const assistant = llmRes.choices?.[0]?.message;

      if (!assistant) {
        return res.status(500).json({ error: "LLM returned no message" });
      }

      memoryStore.appendMessage(sid, assistant);

      const chatResponse: ChatResponse = {
        id: llmRes.id,
        model: llmRes.model,
        message: assistant,
        sessionId: sid,
      };

      return res.json(chatResponse);
    } catch (err) {
      console.error("Chat error (LLM unavailable):", err);

      // Return an assistant message indicating the model is unavailable
      const assistantFallback: ApiMessage = {
        role: "assistant",
        content:
          "Sorry, the model is unavailable right now. Please try again in a moment.",
      };

      memoryStore.appendMessage(sid, assistantFallback);

      const chatResponse: ChatResponse = {
        id: sid,
        model,
        message: assistantFallback,
        sessionId: sid,
      };

      return res.status(200).json(chatResponse);
    }
  } catch (error) {
    console.error("Chat error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

export default router;
