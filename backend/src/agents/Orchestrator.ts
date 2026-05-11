// ============================================================
//  Ultra Agent Orchestrator — routes every AgentMode
// ============================================================
import { v4 as uuidv4 } from "uuid";
import { callLLM, streamLLM, DEFAULT_MODELS } from "../config/llm";
import { ResearchAgent } from "./ResearchAgent";
import { CodeAgent } from "./CodeAgent";
import { WebDevAgent } from "./WebDevAgent";
import { DataAgent } from "./DataAgent";
import { WritingAgent } from "./WritingAgent";
import { TaskAgent } from "./TaskAgent";
import { FileAgent } from "./FileAgent";
import { logger } from "../utils/logger";
import type {
  AgentRequest,
  AgentResponse,
  AgentMode,
  Artifact,
  LLMProvider,
} from "../types";

export class UltraAgentOrchestrator {
  private researchAgent = new ResearchAgent();
  private codeAgent = new CodeAgent();
  private webDevAgent = new WebDevAgent();
  private dataAgent = new DataAgent();
  private writingAgent = new WritingAgent();
  private taskAgent = new TaskAgent();
  private fileAgent = new FileAgent();

  // ── Main entry point ─────────────────────────────────────────────────────
  async run(req: AgentRequest): Promise<AgentResponse> {
    const id = uuidv4();
    const start = Date.now();
    const provider: LLMProvider = req.provider ?? "anthropic";

    logger.info(`[${id}] Mode=${req.mode} Provider=${provider} Prompt="${req.prompt.slice(0, 80)}..."`);

    try {
      let result: AgentResponse;

      switch (req.mode as AgentMode) {
        // ── Conversational ─────────────────────────────────────────────────
        case "chat":
          result = await this.handleChat(req, id, provider);
          break;

        // ── Research ───────────────────────────────────────────────────────
        case "research":
          result = await this.researchAgent.research(req, id, provider);
          break;

        case "deep_research":
          result = await this.researchAgent.deepResearch(req, id, provider);
          break;

        // ── Code ───────────────────────────────────────────────────────────
        case "code":
          result = await this.codeAgent.generate(req, id, provider);
          break;

        case "debug":
          result = await this.codeAgent.debug(req, id, provider);
          break;

        case "code_review":
          result = await this.codeAgent.review(req, id, provider);
          break;

        case "refactor":
          result = await this.codeAgent.refactor(req, id, provider);
          break;

        case "test_generation":
          result = await this.codeAgent.generateTests(req, id, provider);
          break;

        // ── Web Dev ────────────────────────────────────────────────────────
        case "web_dev":
          result = await this.webDevAgent.buildApp(req, id, provider);
          break;

        case "ui_generation":
          result = await this.webDevAgent.generateUI(req, id, provider);
          break;

        case "api_design":
          result = await this.webDevAgent.designAPI(req, id, provider);
          break;

        // ── Backend ────────────────────────────────────────────────────────
        case "database_design":
          result = await this.webDevAgent.designDatabase(req, id, provider);
          break;

        case "backend_dev":
          result = await this.webDevAgent.buildBackend(req, id, provider);
          break;

        case "devops":
          result = await this.webDevAgent.buildDevOps(req, id, provider);
          break;

        // ── Data / Science / Math ──────────────────────────────────────────
        case "data_analysis":
          result = await this.dataAgent.analyze(req, id, provider);
          break;

        case "math":
          result = await this.dataAgent.solveMath(req, id, provider);
          break;

        case "science":
          result = await this.dataAgent.explainScience(req, id, provider);
          break;

        // ── Writing ────────────────────────────────────────────────────────
        case "writing":
          result = await this.writingAgent.write(req, id, provider);
          break;

        case "summarize":
          result = await this.writingAgent.summarize(req, id, provider);
          break;

        case "translate":
          result = await this.writingAgent.translate(req, id, provider);
          break;

        // ── File Operations ────────────────────────────────────────────────
        case "pdf_analysis":
          result = await this.fileAgent.analyzePDF(req, id, provider);
          break;

        case "image_analysis":
          result = await this.fileAgent.analyzeImage(req, id, provider);
          break;

        case "file_conversion":
          result = await this.fileAgent.convert(req, id, provider);
          break;

        // ── Web ────────────────────────────────────────────────────────────
        case "web_scrape":
          result = await this.researchAgent.scrapeWeb(req, id, provider);
          break;

        // ── Task / Agentic ─────────────────────────────────────────────────
        case "task_planning":
          result = await this.taskAgent.planTasks(req, id, provider);
          break;

        case "task_execution":
          result = await this.taskAgent.executeTasks(req, id, provider);
          break;

        case "agent_chain":
          result = await this.runAgentChain(req, id, provider);
          break;

        case "autonomous":
          result = await this.runAutonomous(req, id, provider);
          break;

        default:
          result = await this.handleChat(req, id, provider);
          break;
      }

      result.metadata = {
        ...result.metadata,
        model: result.metadata?.model || DEFAULT_MODELS[provider],
        provider,
        durationMs: Date.now() - start,
      };

      logger.info(`[${id}] Completed in ${Date.now() - start}ms`);
      return result;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      logger.error(`[${id}] Agent error:`, err);
      return {
        id,
        mode: req.mode,
        content: `Agent encountered an error: ${message}`,
        error: message,
        metadata: {
          model: DEFAULT_MODELS[provider],
          provider,
          durationMs: Date.now() - start,
        },
      };
    }
  }

  // ── Streaming run ─────────────────────────────────────────────────────────
  async *runStream(req: AgentRequest): AsyncGenerator<string> {
    const provider: LLMProvider = req.provider ?? "anthropic";
    const system = this.getSystemPrompt(req.mode);
    const messages = [
      ...(req.messages || []),
      { role: "user" as const, content: req.prompt },
    ];
    yield* streamLLM({ provider, system, messages, temperature: req.temperature });
  }

  // ── Chat handler ──────────────────────────────────────────────────────────
  private async handleChat(
    req: AgentRequest,
    id: string,
    provider: LLMProvider
  ): Promise<AgentResponse> {
    const system = `You are Ultra Agent, a world-class AI assistant.
You are knowledgeable, precise, helpful, and thorough.
Format responses in Markdown where appropriate.
Today is ${new Date().toDateString()}.`;

    const messages = [
      ...(req.messages || []),
      { role: "user" as const, content: req.prompt },
    ];

    const response = await callLLM({
      provider,
      system,
      messages,
      temperature: req.temperature ?? 0.7,
      maxTokens: req.maxTokens ?? 4096,
    });

    return {
      id,
      mode: req.mode,
      content: response.content,
      usage: {
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.inputTokens + response.outputTokens,
      },
      metadata: {
        model: DEFAULT_MODELS[provider],
        provider,
        durationMs: 0,
      },
    };
  }

  // ── Agent chain: decompose → route each sub-task → synthesize ────────────
  private async runAgentChain(
    req: AgentRequest,
    id: string,
    provider: LLMProvider
  ): Promise<AgentResponse> {
    const decompositionPrompt = `You are an expert task decomposer.
Analyze the following request and break it into 2-5 specialized sub-tasks.
Each sub-task should have a clear mode from this list:
chat, research, code, debug, web_dev, ui_generation, api_design, database_design,
backend_dev, data_analysis, math, writing, summarize.

Request: ${req.prompt}

Respond ONLY with a JSON array like:
[
  { "mode": "research", "prompt": "..." },
  { "mode": "code", "prompt": "..." }
]`;

    const decompositionRes = await callLLM({
      provider,
      messages: [{ role: "user", content: decompositionPrompt }],
      temperature: 0.3,
      maxTokens: 1024,
    });

    let subtasks: Array<{ mode: AgentMode; prompt: string }> = [];
    try {
      const jsonMatch = decompositionRes.content.match(/\[[\s\S]*\]/);
      if (jsonMatch) subtasks = JSON.parse(jsonMatch[0]);
    } catch {
      subtasks = [{ mode: "chat", prompt: req.prompt }];
    }

    const results: string[] = [];
    const artifacts: Artifact[] = [];
    const steps: string[] = [];

    for (const subtask of subtasks) {
      steps.push(`Running ${subtask.mode}: ${subtask.prompt.slice(0, 60)}...`);
      const subResult = await this.run({
        ...req,
        mode: subtask.mode,
        prompt: subtask.prompt,
        messages: [],
      });
      results.push(`## ${subtask.mode.toUpperCase()}\n\n${subResult.content}`);
      if (subResult.artifacts) artifacts.push(...subResult.artifacts);
    }

    const synthesisRes = await callLLM({
      provider,
      messages: [
        {
          role: "user",
          content: `Synthesize these results into one coherent final response for the original request: "${req.prompt}"\n\n${results.join("\n\n---\n\n")}`,
        },
      ],
      temperature: 0.5,
      maxTokens: 4096,
    });

    return {
      id,
      mode: req.mode,
      content: synthesisRes.content,
      artifacts,
      metadata: {
        model: DEFAULT_MODELS[provider],
        provider,
        durationMs: 0,
        stepsCompleted: steps,
      },
    };
  }

  // ── Autonomous agent: iterative tool-use loop ─────────────────────────────
  private async runAutonomous(
    req: AgentRequest,
    id: string,
    provider: LLMProvider
  ): Promise<AgentResponse> {
    const systemPrompt = `You are an autonomous AI agent. You can plan, research, code, and synthesize.
Think step by step. If you need to research something, say "RESEARCH: <query>".
If you need to write code, say "CODE: <description>".
If you need to analyze data, say "ANALYZE: <description>".
When done, provide your final comprehensive answer.`;

    const messages = [
      { role: "user" as const, content: req.prompt },
    ];

    const steps: string[] = [];
    const artifacts: Artifact[] = [];
    let finalContent = "";
    const MAX_ITERATIONS = 5;

    for (let i = 0; i < MAX_ITERATIONS; i++) {
      const res = await callLLM({
        provider,
        system: systemPrompt,
        messages,
        temperature: 0.5,
        maxTokens: 4096,
      });

      messages.push({ role: "assistant", content: res.content });

      // Check for tool invocations
      if (res.content.includes("RESEARCH:")) {
        const match = res.content.match(/RESEARCH:\s*(.+)/);
        if (match) {
          const query = match[1].trim();
          steps.push(`Researching: ${query}`);
          const searchResult = await this.researchAgent.quickSearch(query);
          messages.push({ role: "user", content: `Research results for "${query}":\n${searchResult}` });
          continue;
        }
      }

      if (res.content.includes("CODE:")) {
        const match = res.content.match(/CODE:\s*(.+)/);
        if (match) {
          steps.push(`Generating code: ${match[1].trim()}`);
          const codeResult = await this.codeAgent.generate(
            { ...req, prompt: match[1].trim(), mode: "code" },
            uuidv4(),
            provider
          );
          if (codeResult.artifacts) artifacts.push(...codeResult.artifacts);
          messages.push({ role: "user", content: `Code generated:\n${codeResult.content}` });
          continue;
        }
      }

      // No more tool calls — done
      finalContent = res.content;
      steps.push("Completed autonomous execution");
      break;
    }

    return {
      id,
      mode: req.mode,
      content: finalContent,
      artifacts,
      metadata: {
        model: DEFAULT_MODELS[provider],
        provider,
        durationMs: 0,
        stepsCompleted: steps,
      },
    };
  }

  // ── System prompt per mode ────────────────────────────────────────────────
  getSystemPrompt(mode: AgentMode): string {
    const prompts: Partial<Record<AgentMode, string>> = {
      chat: "You are Ultra Agent, a helpful, knowledgeable AI assistant.",
      research: "You are a world-class research analyst with expertise in synthesizing information.",
      deep_research: "You are a PhD-level research specialist. Provide comprehensive, cited, multi-angle research.",
      code: "You are an expert software engineer. Write clean, well-commented, production-ready code.",
      debug: "You are a debugging expert. Identify root causes and provide thorough fixes.",
      code_review: "You are a senior code reviewer. Provide detailed, constructive feedback.",
      refactor: "You are a refactoring expert. Improve code quality without changing behavior.",
      test_generation: "You are a testing expert. Write comprehensive, meaningful tests.",
      web_dev: "You are a full-stack web developer. Build complete, modern web applications.",
      ui_generation: "You are a UI/UX expert. Design beautiful, accessible, responsive interfaces.",
      api_design: "You are an API architect. Design clean, RESTful/GraphQL APIs.",
      database_design: "You are a database architect. Design efficient, normalized schemas.",
      backend_dev: "You are a backend engineer. Build scalable, secure server applications.",
      devops: "You are a DevOps engineer. Provide CI/CD, Docker, Kubernetes configurations.",
      data_analysis: "You are a data scientist. Analyze data and provide actionable insights.",
      math: "You are a mathematics expert. Solve problems step by step with rigorous proofs.",
      science: "You are a scientist. Explain concepts accurately with evidence.",
      writing: "You are a professional writer. Create engaging, well-structured content.",
      summarize: "You are a summarization expert. Extract key information concisely.",
      translate: "You are an expert translator. Provide accurate, natural translations.",
    };
    return prompts[mode] || "You are Ultra Agent, a helpful AI assistant.";
  }
}
