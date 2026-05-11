// ============================================================
//  File Agent — PDF analysis, image analysis, file conversion
// ============================================================
import fs from "fs";
import path from "path";
import { callLLM } from "../config/llm";
import { logger } from "../utils/logger";
import type { AgentRequest, AgentResponse, LLMProvider } from "../types";

export class FileAgent {
  // ── PDF Analysis ──────────────────────────────────────────────────────────
  async analyzePDF(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    let pdfContent = req.prompt;

    // If a file was uploaded, try to extract text
    if (req.files && req.files.length > 0) {
      const pdfFile = req.files.find(
        (f) => f.mimetype === "application/pdf" || f.originalname.endsWith(".pdf")
      );
      if (pdfFile) {
        pdfContent = await this.extractPDFText(pdfFile.path);
      }
    }

    const system = `You are an expert document analyst.
Analyze the provided document and extract all relevant information.

Provide:
1. **Document Overview** — type, purpose, key topics
2. **Main Content Summary** — comprehensive summary
3. **Key Facts & Data** — important numbers, dates, names
4. **Sections Breakdown** — structure of the document
5. **Action Items** — if any tasks or decisions are mentioned
6. **Questions Answered** — respond to any specific questions asked

Be thorough and accurate. Quote relevant passages when useful.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        {
          role: "user",
          content: pdfContent.length > 100
            ? `Analyze this document:\n\n${pdfContent.slice(0, 50000)}`
            : `No document content found. Original prompt: ${req.prompt}`,
        },
      ],
      temperature: 0.2,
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

  // ── Image Analysis ────────────────────────────────────────────────────────
  async analyzeImage(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    // For Anthropic/OpenAI vision, we'd pass the base64 image
    // This implementation provides a framework for it
    const hasFile = req.files && req.files.length > 0;
    const imageFile = hasFile
      ? req.files!.find((f) => f.mimetype.startsWith("image/"))
      : null;

    let userContent: string;

    if (imageFile && provider === "anthropic") {
      // Build vision request
      const imageData = fs.readFileSync(imageFile.path).toString("base64");
      const mediaType = imageFile.mimetype as "image/jpeg" | "image/png" | "image/gif" | "image/webp";

      const anthropic = (await import("@anthropic-ai/sdk")).default;
      const client = new anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

      const response = await client.messages.create({
        model: "claude-opus-4-5",
        max_tokens: req.maxTokens || 4096,
        system: `You are an expert visual analyst. Analyze images with extreme detail and precision.
Cover: content description, text extraction (OCR), objects/people/scenes, colors, composition,
technical aspects, and any specific questions asked.`,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType, data: imageData } },
              { type: "text", text: req.prompt || "Analyze this image in detail." },
            ],
          },
        ],
      });

      const content = response.content.map((b) => (b.type === "text" ? b.text : "")).join("");
      return {
        id,
        mode: req.mode,
        content,
        usage: {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
        metadata: { model: "claude-opus-4-5", provider, durationMs: 0 },
      };
    }

    // Fallback: text description analysis
    userContent = req.prompt || "Describe the image analysis task.";

    const response = await callLLM({
      provider,
      system: "You are an image analysis expert. Help with image-related analysis and questions.",
      messages: [{ role: "user", content: userContent }],
      temperature: 0.3,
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
      metadata: { model: "", provider, durationMs: 0 },
    };
  }

  // ── File Conversion ───────────────────────────────────────────────────────
  async convert(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a file conversion expert.
Convert content between formats and provide the converted output.

Supported conversions:
- Markdown ↔ HTML
- JSON ↔ YAML ↔ TOML
- CSV → JSON / Markdown table
- SQL DDL → TypeScript types
- TypeScript types → Zod schema
- JSON Schema → TypeScript types
- OpenAPI → TypeScript client code
- XML → JSON
- Config formats (env → JSON, etc.)

Provide the converted content in a properly labeled code block.`;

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

    const artifacts = this.extractConversionArtifacts(response.content);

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

  // ── Extract PDF text ──────────────────────────────────────────────────────
  private async extractPDFText(filePath: string): Promise<string> {
    try {
      const pdfParse = await import("pdf-parse");
      const buffer = fs.readFileSync(filePath);
      const data = await pdfParse.default(buffer);
      return data.text;
    } catch (err) {
      logger.error("PDF extraction error:", err);
      return `[PDF extraction failed: ${String(err)}]`;
    }
  }

  private extractConversionArtifacts(content: string) {
    const artifacts = [];
    const regex = /```(\w+)?\n([\s\S]*?)```/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      const language = match[1] || "text";
      const code = match[2].trim();
      if (code.length > 5) {
        artifacts.push({
          type: "code" as const,
          language,
          content: code,
          filename: `converted.${language}`,
          description: `Converted to ${language}`,
        });
      }
    }
    return artifacts;
  }
}
