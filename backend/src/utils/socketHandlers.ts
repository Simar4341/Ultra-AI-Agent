import type { Server } from "socket.io";
import { UltraAgentOrchestrator } from "../agents/Orchestrator";
import { logger } from "./logger";
import type { AgentRequest } from "../types";

const orchestrator = new UltraAgentOrchestrator();

export function setupSocketHandlers(io: Server): void {
  io.on("connection", (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // ── Agent run (streaming) ─────────────────────────────────────────────
    socket.on("agent:run", async (req: AgentRequest) => {
      socket.emit("agent:start", { id: socket.id, mode: req.mode });

      try {
        for await (const chunk of orchestrator.runStream(req)) {
          socket.emit("agent:chunk", { content: chunk });
        }
        socket.emit("agent:done", { success: true });
      } catch (err) {
        logger.error("Socket agent error:", err);
        socket.emit("agent:error", { error: String(err) });
      }
    });

    // ── Agent run (non-streaming, full response) ──────────────────────────
    socket.on("agent:run_full", async (req: AgentRequest) => {
      socket.emit("agent:start", { id: socket.id, mode: req.mode });
      try {
        const result = await orchestrator.run(req);
        socket.emit("agent:result", result);
      } catch (err) {
        socket.emit("agent:error", { error: String(err) });
      }
    });

    // ── Ping ──────────────────────────────────────────────────────────────
    socket.on("ping", () => socket.emit("pong", { time: Date.now() }));

    socket.on("disconnect", () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
}
