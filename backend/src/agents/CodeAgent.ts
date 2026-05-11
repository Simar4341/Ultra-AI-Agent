// ============================================================
//  Code Agent — generate, debug, review, refactor, test
// ============================================================
import { callLLM } from "../config/llm";
import { logger } from "../utils/logger";
import type { AgentRequest, AgentResponse, LLMProvider, Artifact } from "../types";

export class CodeAgent {
  // ── Code Generation ───────────────────────────────────────────────────────
  async generate(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are an expert software engineer.
Write clean, production-ready, well-documented code.
Always include:
- Proper error handling
- Type annotations (where the language supports it)
- Inline comments for complex logic
- A brief explanation of the approach
Format code blocks with proper language tags.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: req.temperature ?? 0.2,
      maxTokens: req.maxTokens ?? 8192,
    });

    const artifacts = this.extractCodeBlocks(response.content);

    return {
      id,
      mode: req.mode,
      content: response.content,
      artifacts,
      usage: {
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.inputTokens + response.outputTokens,
      },
      metadata: { model: "", provider, durationMs: 0 },
    };
  }

  // ── Debugging ─────────────────────────────────────────────────────────────
  async debug(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are an expert debugger and software engineer.
Analyze the provided code and/or error message.
Your response must include:
1. **Root Cause Analysis** — What is actually wrong
2. **Step-by-step Explanation** — Why the bug occurs
3. **Fixed Code** — The corrected version with comments
4. **Prevention Tips** — How to avoid similar issues
Be precise and thorough.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.1,
      maxTokens: req.maxTokens ?? 8192,
    });

    const artifacts = this.extractCodeBlocks(response.content);

    return {
      id,
      mode: req.mode,
      content: response.content,
      artifacts,
      usage: {
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.inputTokens + response.outputTokens,
      },
      metadata: { model: "", provider, durationMs: 0 },
    };
  }

  // ── Code Review ───────────────────────────────────────────────────────────
  async review(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a senior software engineer conducting a thorough code review.
Analyze the code and provide structured feedback covering:

## Security Issues (Critical / High / Medium / Low)
## Performance Issues
## Code Quality & Maintainability
## Bug Risks
## Best Practice Violations
## Positive Aspects
## Recommended Refactoring

Rate the overall code quality: (1-10) and provide a brief justification.
Be constructive, specific, and actionable.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: `Review this code:\n\n${req.prompt}` },
      ],
      temperature: 0.3,
      maxTokens: req.maxTokens ?? 6144,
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
      metadata: { model: "", provider, durationMs: 0 },
    };
  }

  // ── Refactor ──────────────────────────────────────────────────────────────
  async refactor(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a refactoring expert.
Your goal: improve code quality, readability, and maintainability WITHOUT changing functionality.
Apply:
- SOLID principles
- DRY (Don't Repeat Yourself)
- Clean Code principles
- Modern language idioms
- Better naming conventions
- Reduced complexity

Provide:
1. Refactored code (complete, runnable)
2. Change summary (what changed and why)
3. Before/after comparison for key changes`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: `Refactor this code:\n\n${req.prompt}` },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 8192,
    });

    const artifacts = this.extractCodeBlocks(response.content);

    return {
      id,
      mode: req.mode,
      content: response.content,
      artifacts,
      usage: {
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.inputTokens + response.outputTokens,
      },
      metadata: { model: "", provider, durationMs: 0 },
    };
  }

  // ── Test Generation ───────────────────────────────────────────────────────
  async generateTests(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a test engineering expert.
Write comprehensive test suites for the provided code.
Include:
- Unit tests (happy path, edge cases, error cases)
- Integration tests (if applicable)
- Mocking strategies
- Test descriptions that explain WHAT is being tested and WHY
- Setup and teardown where needed

Use the appropriate testing framework for the language:
- TypeScript/JavaScript: Jest or Vitest
- Python: pytest
- Go: testing package
- Java: JUnit 5
- Rust: built-in #[test]
- Other: most popular framework`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: `Generate tests for:\n\n${req.prompt}` },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 8192,
    });

    const artifacts = this.extractCodeBlocks(response.content);

    return {
      id,
      mode: req.mode,
      content: response.content,
      artifacts,
      usage: {
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.inputTokens + response.outputTokens,
      },
      metadata: { model: "", provider, durationMs: 0 },
    };
  }

  // ── Execute code via Judge0 ───────────────────────────────────────────────
  async executeCode(code: string, language: string): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    const LANGUAGE_IDS: Record<string, number> = {
      python: 71, javascript: 63, typescript: 74, java: 62,
      cpp: 54, c: 50, go: 60, rust: 73, ruby: 72,
      php: 68, kotlin: 78, swift: 83, bash: 46,
    };

    const langId = LANGUAGE_IDS[language.toLowerCase()];
    if (!langId) return { stdout: "", stderr: `Language '${language}' not supported for execution`, exitCode: 1 };

    if (!process.env.JUDGE0_API_KEY) {
      return { stdout: "", stderr: "Code execution not configured (JUDGE0_API_KEY missing)", exitCode: 1 };
    }

    try {
      const submitRes = await fetch(`${process.env.JUDGE0_API_URL}/submissions?base64_encoded=false&wait=true`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-RapidAPI-Key": process.env.JUDGE0_API_KEY,
          "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
        },
        body: JSON.stringify({ source_code: code, language_id: langId }),
      });

      if (!submitRes.ok) throw new Error("Judge0 submission failed");

      const result = (await submitRes.json()) as {
        stdout?: string;
        stderr?: string;
        status?: { id: number };
        exit_code?: number;
      };

      return {
        stdout: result.stdout || "",
        stderr: result.stderr || "",
        exitCode: result.exit_code ?? (result.status?.id === 3 ? 0 : 1),
      };
    } catch (err) {
      logger.error("Code execution error:", err);
      return { stdout: "", stderr: String(err), exitCode: 1 };
    }
  }

  // ── Extract code blocks from markdown ─────────────────────────────────────
  extractCodeBlocks(content: string): Artifact[] {
    const artifacts: Artifact[] = [];
    const regex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;

    while ((match = regex.exec(content)) !== null) {
      const language = match[1] || "text";
      const code = match[2].trim();
      if (code.length > 10) {
        artifacts.push({
          type: "code",
          language,
          content: code,
          filename: this.guessFilename(code, language),
          description: `${language} code block`,
        });
      }
    }

    return artifacts;
  }

  private guessFilename(code: string, language: string): string {
    const exts: Record<string, string> = {
      typescript: "ts", javascript: "js", python: "py", java: "java",
      go: "go", rust: "rs", cpp: "cpp", c: "c", html: "html",
      css: "css", sql: "sql", bash: "sh", shell: "sh", yaml: "yaml",
      json: "json", markdown: "md",
    };
    const ext = exts[language.toLowerCase()] || "txt";

    // Try to detect class/function name
    const classMatch = code.match(/(?:class|interface)\s+(\w+)/);
    const funcMatch = code.match(/(?:function|def|func)\s+(\w+)/);
    const name = classMatch?.[1] || funcMatch?.[1];

    return name ? `${name}.${ext}` : `output.${ext}`;
  }
}
