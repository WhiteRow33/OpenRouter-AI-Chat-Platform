import { Router, Request, Response } from "express";
import { memoryStore } from "../db/memoryStore";
import { HistoryResponse } from "@shared/types/models";

const router = Router();

router.get("/", (_req: Request, res: Response) => {
  try {
    const sessions = memoryStore.getAllSessions();

    const response: HistoryResponse = {
      sessions,
    };

    return res.json(response);
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

router.get("/:sessionId", (req: Request, res: Response) => {
  try {
    const sessionId = req.params.sessionId;
    const session = memoryStore.getSession(sessionId);

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    return res.json(session);
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

router.patch("/:sessionId/title", (req: Request, res: Response) => {
  try {
    const sessionId = req.params.sessionId;
    const { title } = req.body;

    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "Invalid title" });
    }

    const session = memoryStore.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    memoryStore.updateTitle(sessionId, title.trim());

    return res.json({ success: true });
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

router.delete("/:sessionId", (req: Request, res: Response) => {
  try {
    const sessionId = req.params.sessionId;
    const existing = memoryStore.getSession(sessionId);

    if (!existing) {
      return res.status(404).json({ error: "Session not found" });
    }

    memoryStore.deleteSession(sessionId);

    return res.json({ success: true });
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});


router.delete("/", (_req: Request, res: Response) => {
  try {
    memoryStore.clearAll();
    return res.json({ success: true });
  } catch (error) {
    console.error("History error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

export default router;
