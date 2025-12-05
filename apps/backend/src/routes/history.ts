import { Router, Request, Response } from "express";
import { SpanStatusCode } from "@opentelemetry/api";
import { HistoryResponse } from "@shared/types/models";
import { memoryStore } from "../db/memoryStore";
import { runWithSpan } from "../services/tracingUtils";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    return await runWithSpan(
      "history.listSessions",
      async (span) => {
        const sessions = memoryStore.getAllSessions();
        span.setAttribute("chat.sessions.count", sessions.length);
        span.setStatus({ code: SpanStatusCode.OK });

        const response: HistoryResponse = {
          sessions,
        };

        return res.json(response);
      },
      { attributes: { "http.route": "/api/history" } },
      "history-route",
      false
    );
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

router.get("/:sessionId", async (req: Request, res: Response) => {
  try {
    return await runWithSpan(
      "history.getSession",
      async (span) => {
        const sessionId = req.params.sessionId;
        span.setAttribute("chat.session.id", sessionId);

        const session = memoryStore.getSession(sessionId);

        if (!session) {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: "Session not found",
          });
          return res.status(404).json({ error: "Session not found" });
        }

        span.setStatus({ code: SpanStatusCode.OK });
        return res.json(session);
      },
      { attributes: { "http.route": "/api/history/:sessionId" } },
      "history-route",
      false
    );
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

router.patch("/:sessionId/title", async (req: Request, res: Response) => {
  try {
    return await runWithSpan(
      "history.updateTitle",
      async (span) => {
        const sessionId = req.params.sessionId;
        const { title } = req.body;
        span.setAttribute("chat.session.id", sessionId);

        if (!title || typeof title !== "string") {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: "Invalid title",
          });
          return res.status(400).json({ error: "Invalid title" });
        }

        const session = memoryStore.getSession(sessionId);
        if (!session) {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: "Session not found",
          });
          return res.status(404).json({ error: "Session not found" });
        }

        memoryStore.updateTitle(sessionId, title.trim());
        span.setStatus({ code: SpanStatusCode.OK });

        return res.json({ success: true });
      },
      { attributes: { "http.route": "/api/history/:sessionId/title" } },
      "history-route",
      false
    );
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

router.delete("/:sessionId", async (req: Request, res: Response) => {
  try {
    return await runWithSpan(
      "history.deleteSession",
      async (span) => {
        const sessionId = req.params.sessionId;
        span.setAttribute("chat.session.id", sessionId);

        const existing = memoryStore.getSession(sessionId);

        if (!existing) {
          span.setStatus({
            code: SpanStatusCode.ERROR,
            message: "Session not found",
          });
          return res.status(404).json({ error: "Session not found" });
        }

        memoryStore.deleteSession(sessionId);
        span.setStatus({ code: SpanStatusCode.OK });

        return res.json({ success: true });
      },
      { attributes: { "http.route": "/api/history/:sessionId" } },
      "history-route",
      false
    );
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

router.delete("/", async (_req: Request, res: Response) => {
  try {
    return await runWithSpan(
      "history.clearAll",
      async (span) => {
        memoryStore.clearAll();
        span.setAttribute("chat.sessions.cleared", true);
        span.setStatus({ code: SpanStatusCode.OK });
        return res.json({ success: true });
      },
      { attributes: { "http.route": "/api/history" } },
      "history-route",
      false
    );
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

export default router;
