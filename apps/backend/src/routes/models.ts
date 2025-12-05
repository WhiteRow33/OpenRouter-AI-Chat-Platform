import { Router, Request, Response } from "express";
import { routingService } from "../services/routingService";
import { ModelsResponse } from "@shared/types/models";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const models = await routingService.getModels();

    const response: ModelsResponse = {
      models,
    };

    return res.json(response);
  } catch (error) {
    console.error("Models error:", error);
    return res.status(500).json({
      error:
        error instanceof Error ? error.message : "Internal server error",
    });
  }
});

export default router;
