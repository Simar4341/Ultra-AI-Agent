import { Router, type Request, type Response, type NextFunction } from "express";
import { body, validationResult } from "express-validator";
import { UltraAgentOrchestrator } from "../agents/Orchestrator";
import { createError } from "../middleware/errorHandler";
import { logger } from "../utils/logger";
import type { AgentRequest } from "../types";

export const agentRouter = Router();
const orchestrator = new UltraAgentOrchestrator();

const validateAgentRequest = [
  body("mode").isString().notEmpty().withMessage("mode is required"),
  body("prompt").isString().notEmpty().withMessage("prompt is required"),
  body("provider").optional().isIn(["anthropic", "openai", "gemini", "groq", "mistral", "cohere"]),
  body("temperature").optional().isFloat({ min: 0, max: 2 }),
  body("maxTokens").optional().isInt({ min: 1, max: 32768 }),
];

// ── POST /api/agent/run ───────────────────────────────────────────────────────
agentRouter.post(
  "/run",
  validateAgentRequest,
  async (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(createError(JSON.stringify(errors.array()), 400, "VALIDATION_ERROR"));
    }

    const agentReq: AgentRequest = {
      mode: req.body.mode,
      prompt: req.body.prompt,
      messages: req.body.messages || [],
      provider: req.body.provider || "anthropic",
      model: req.body.model,
      temperature: req.body.temperature,
      maxTokens: req.body.maxTokens,
      options: req.body.options || {},
      sessionId: req.body.sessionId,
    };

    try {
      const result = await orchestrator.run(agentReq);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

// ── POST /api/agent/stream ────────────────────────────────────────────────────
agentRouter.post("/stream", async (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const agentReq: AgentRequest = {
    mode: req.body.mode || "chat",
    prompt: req.body.prompt || "",
    messages: req.body.messages || [],
    provider: req.body.provider || "anthropic",
    temperature: req.body.temperature,
    maxTokens: req.body.maxTokens,
    sessionId: req.body.sessionId,
  };

  try {
    for await (const chunk of orchestrator.runStream(agentReq)) {
      res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (err) {
    logger.error("Stream error:", err);
    res.write(`data: ${JSON.stringify({ error: String(err) })}\n\n`);
    res.end();
  }
});

// ── GET /api/agent/modes ──────────────────────────────────────────────────────
agentRouter.get("/modes", (_req, res) => {
  const modes = [
    { id: "chat",            label: "Chat",              category: "General",    description: "Conversational AI assistant" },
    { id: "research",        label: "Research",          category: "Research",   description: "Web-backed research with citations" },
    { id: "deep_research",   label: "Deep Research",     category: "Research",   description: "Multi-query comprehensive research" },
    { id: "code",            label: "Code Generation",   category: "Code",       description: "Write production-ready code" },
    { id: "debug",           label: "Debug",             category: "Code",       description: "Find and fix bugs" },
    { id: "code_review",     label: "Code Review",       category: "Code",       description: "Security & quality review" },
    { id: "refactor",        label: "Refactor",          category: "Code",       description: "Improve code quality" },
    { id: "test_generation", label: "Write Tests",       category: "Code",       description: "Generate comprehensive test suites" },
    { id: "web_dev",         label: "Full-Stack App",    category: "Web Dev",    description: "Build complete web applications" },
    { id: "ui_generation",   label: "UI Components",     category: "Web Dev",    description: "Generate React/Vue/HTML components" },
    { id: "api_design",      label: "API Design",        category: "Web Dev",    description: "REST/GraphQL API specification" },
    { id: "database_design", label: "Database Design",   category: "Backend",    description: "Schema, migrations, indexes" },
    { id: "backend_dev",     label: "Backend Dev",       category: "Backend",    description: "Server, auth, middleware" },
    { id: "devops",          label: "DevOps",            category: "Backend",    description: "Docker, K8s, CI/CD pipelines" },
    { id: "data_analysis",   label: "Data Analysis",     category: "Data",       description: "Statistics, insights, visualizations" },
    { id: "math",            label: "Math Solver",       category: "Data",       description: "Step-by-step math solutions" },
    { id: "science",         label: "Science",           category: "Data",       description: "Scientific explanations" },
    { id: "writing",         label: "Writing",           category: "Writing",    description: "Articles, blogs, essays, stories" },
    { id: "summarize",       label: "Summarize",         category: "Writing",    description: "Extract key information" },
    { id: "translate",       label: "Translate",         category: "Writing",    description: "Translate between languages" },
    { id: "pdf_analysis",    label: "PDF Analysis",      category: "Files",      description: "Extract and analyze documents" },
    { id: "image_analysis",  label: "Image Analysis",    category: "Files",      description: "Vision AI analysis" },
    { id: "file_conversion", label: "File Conversion",   category: "Files",      description: "Convert between formats" },
    { id: "web_scrape",      label: "Web Scrape",        category: "Web",        description: "Extract content from URLs" },
    { id: "task_planning",   label: "Task Planning",     category: "Agents",     description: "Break goals into actionable tasks" },
    { id: "task_execution",  label: "Task Execution",    category: "Agents",     description: "Execute multi-step task plans" },
    { id: "agent_chain",     label: "Agent Chain",       category: "Agents",     description: "Decompose and chain specialized agents" },
    { id: "autonomous",      label: "Autonomous Agent",  category: "Agents",     description: "Self-directed iterative execution" },
  ];
  res.json({ modes });
});
