import { Router, type Request, type Response, type NextFunction } from "express";
import { v4 as uuidv4 } from "uuid";
import { getDb } from "../config/database";
import { UltraAgentOrchestrator } from "../agents/Orchestrator";
import { logger } from "../utils/logger";
import type { Session, Message } from "../types";

export const chatRouter = Router();
const orchestrator = new UltraAgentOrchestrator();

// ── Create session ─────────────────────────────────────────────────────────
chatRouter.post("/sessions", (req: Request, res: Response) => {
  const db = getDb();
  const id = uuidv4();
  const mode = req.body.mode || "chat";

  db.prepare(
    "INSERT INTO sessions (id, mode, messages, metadata) VALUES (?, ?, '[]', ?)"
  ).run(id, mode, JSON.stringify(req.body.metadata || {}));

  res.status(201).json({ id, mode, messages: [], createdAt: new Date().toISOString() });
});

// ── Get session ────────────────────────────────────────────────────────────
chatRouter.get("/sessions/:id", (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const row = db.prepare("SELECT * FROM sessions WHERE id = ?").get(req.params.id) as
      | Record<string, unknown>
      | undefined;

    if (!row) { res.status(404).json({ error: "Session not found" }); return; }

    res.json({
      id: row.id,
      mode: row.mode,
      messages: JSON.parse(row.messages as string),
      metadata: JSON.parse((row.metadata as string) || "{}"),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    } as Session);
  } catch (err) { next(err); }
});

// ── List sessions ──────────────────────────────────────────────────────────
chatRouter.get("/sessions", (_req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const rows = db.prepare(
      "SELECT id, mode, created_at, updated_at FROM sessions ORDER BY updated_at DESC LIMIT 50"
    ).all() as Array<Record<string, unknown>>;
    res.json(rows);
  } catch (err) { next(err); }
});

// ── Delete session ─────────────────────────────────────────────────────────
chatRouter.delete("/sessions/:id", (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    db.prepare("DELETE FROM sessions WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  } catch (err) { next(err); }
});

// ── Send message ───────────────────────────────────────────────────────────
chatRouter.post("/sessions/:id/messages", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const sessionRow = db.prepare("SELECT * FROM sessions WHERE id = ?").get(req.params.id) as
      | Record<string, unknown>
      | undefined;

    if (!sessionRow) { res.status(404).json({ error: "Session not found" }); return; }

    const messages: Message[] = JSON.parse(sessionRow.messages as string);
    const userMessage: Message = { role: "user", content: req.body.content };
    messages.push(userMessage);

    const result = await orchestrator.run({
      mode: (sessionRow.mode as string) as never || "chat",
      prompt: req.body.content,
      messages: messages.slice(-20), // Last 20 messages as context
      provider: req.body.provider || "anthropic",
      sessionId: req.params.id,
    });

    const assistantMessage: Message = { role: "assistant", content: result.content };
    messages.push(assistantMessage);

    db.prepare(
      "UPDATE sessions SET messages = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(JSON.stringify(messages), req.params.id);

    res.json({
      userMessage,
      assistantMessage,
      artifacts: result.artifacts,
      metadata: result.metadata,
      usage: result.usage,
    });
  } catch (err) { next(err); }
});

// ── Stream message ─────────────────────────────────────────────────────────
chatRouter.post("/sessions/:id/stream", async (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const db = getDb();
    const sessionRow = db.prepare("SELECT * FROM sessions WHERE id = ?").get(req.params.id) as
      | Record<string, unknown>
      | undefined;

    const messages: Message[] = sessionRow ? JSON.parse(sessionRow.messages as string) : [];
    let fullContent = "";

    for await (const chunk of orchestrator.runStream({
      mode: req.body.mode || (sessionRow?.mode as string) as never || "chat",
      prompt: req.body.content,
      messages: messages.slice(-20),
      provider: req.body.provider || "anthropic",
      sessionId: req.params.id,
    })) {
      fullContent += chunk;
      res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
    }

    // Save to DB
    if (sessionRow) {
      messages.push({ role: "user", content: req.body.content });
      messages.push({ role: "assistant", content: fullContent });
      db.prepare(
        "UPDATE sessions SET messages = ?, updated_at = datetime('now') WHERE id = ?"
      ).run(JSON.stringify(messages), req.params.id);
    }

    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    logger.error("Chat stream error:", err);
    res.write(`data: ${JSON.stringify({ error: String(err) })}\n\n`);
    res.end();
  }
});
