import "dotenv/config";
import cors from "cors";
import express from "express";
import { Server } from "http";

import { requestTracingMiddleware } from "./middleware/requestTracingMiddleware";
import chatRoutes from "./routes/chat";
import historyRoutes from "./routes/history";
import modelsRoutes from "./routes/models";
import { telemetryService } from "./services/telemetryService";

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
// Start an explicit request span so business spans nest cleanly beneath the HTTP span.
app.use(requestTracingMiddleware);

// Routes
app.use("/api/chat", chatRoutes);
app.use("/api/models", modelsRoutes);
app.use("/api/history", historyRoutes);

// Health check endpoint
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

let server: Server;

const start = async () => {
  await telemetryService.initialize();
  server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
  });
};

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});

const shutdown = async (signal: string) => {
  console.log(`${signal} received, shutting down gracefully`);
  await telemetryService.shutdown();
  server?.close(() => {
    console.log("Server closed");
    process.exit(0);
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export default app;
