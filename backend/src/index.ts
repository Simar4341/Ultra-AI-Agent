import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { createServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import rateLimit from "express-rate-limit";
import path from "path";
import fs from "fs";

import { logger } from "./utils/logger";
import { initDatabase } from "./config/database";
import { errorHandler } from "./middleware/errorHandler";
import { agentRouter } from "./routes/agent";
import { chatRouter } from "./routes/chat";
import { researchRouter } from "./routes/research";
import { codeRouter } from "./routes/code";
import { webdevRouter } from "./routes/webdev";
import { fileRouter } from "./routes/files";
import { taskRouter } from "./routes/tasks";
import { setupSocketHandlers } from "./utils/socketHandlers";

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// ── Ensure upload + data dirs ────────────────────────────────────────────────
[
  process.env.UPLOAD_DIR || "./uploads",
  "./data",
  "./logs",
].forEach((dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(morgan("combined", { stream: { write: (msg) => logger.info(msg.trim()) } }));

// ── Rate limiting ────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: "Too many requests — slow down." },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api", limiter);

// ── Static uploads ───────────────────────────────────────────────────────────
app.use("/uploads", express.static(path.resolve(process.env.UPLOAD_DIR || "./uploads")));

// ── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/agent",    agentRouter);
app.use("/api/chat",     chatRouter);
app.use("/api/research", researchRouter);
app.use("/api/code",     codeRouter);
app.use("/api/webdev",   webdevRouter);
app.use("/api/files",    fileRouter);
app.use("/api/tasks",    taskRouter);

// ── Health ───────────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ── Socket.IO ────────────────────────────────────────────────────────────────
setupSocketHandlers(io);

// ── Error handler ────────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Boot ─────────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || "3001", 10);

async function bootstrap() {
  await initDatabase();
  httpServer.listen(PORT, () => {
    logger.info(`🚀 Ultra Agent backend running on http://localhost:${PORT}`);
    logger.info(`🔌 Socket.IO ready`);
  });
}

bootstrap().catch((err) => {
  logger.error("Fatal startup error:", err);
  process.exit(1);
});

export { io };
