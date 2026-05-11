import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { logger } from "../utils/logger";
import type { LLMProvider, Message } from "../types";

// ── Provider clients ─────────────────────────────────────────────────────────
let anthropicClient: Anthropic | null = null;
let openaiClient: OpenAI | null = null;

export function getAnthropicClient(): Anthropic {
  if (!anthropicClient) {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY not set");
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
}

export function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY not set");
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
}

// ── Model defaults per provider ──────────────────────────────────────────────
export const DEFAULT_MODELS: Record<LLMProvider, string> = {
  anthropic: "claude-opus-4-5",
  openai:    "gpt-4o",
  gemini:    "gemini-1.5-pro",
  groq:      "llama-3.1-70b-versatile",
  mistral:   "mistral-large-latest",
  cohere:    "command-r-plus",
};

export interface LLMCallOptions {
  provider: LLMProvider;
  model?: string;
  system?: string;
  messages: Message[];
  temperature?: number;
  maxTokens?: number;
  tools?: AnthropicTool[];
}

export interface AnthropicTool {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface LLMResponse {
  content: string;
  toolCalls?: Array<{
    id: string;
    name: string;
    input: Record<string, unknown>;
  }>;
  inputTokens: number;
  outputTokens: number;
  stopReason?: string;
}

// ── Unified LLM call ─────────────────────────────────────────────────────────
export async function callLLM(opts: LLMCallOptions): Promise<LLMResponse> {
  const {
    provider,
    model,
    system,
    messages,
    temperature = 0.7,
    maxTokens = 8192,
    tools,
  } = opts;

  const resolvedModel = model || DEFAULT_MODELS[provider];
  const start = Date.now();

  try {
    switch (provider) {
      case "anthropic":
        return await callAnthropic({ system, messages, model: resolvedModel, temperature, maxTokens, tools });

      case "openai":
        return await callOpenAI({ system, messages, model: resolvedModel, temperature, maxTokens });

      case "gemini":
        return await callGemini({ system, messages, model: resolvedModel, temperature, maxTokens });

      case "groq":
        return await callGroq({ system, messages, model: resolvedModel, temperature, maxTokens });

      default:
        // Fallback to Anthropic
        return await callAnthropic({ system, messages, model: DEFAULT_MODELS.anthropic, temperature, maxTokens, tools });
    }
  } catch (err: unknown) {
    logger.error(`LLM call failed [${provider}/${resolvedModel}] after ${Date.now() - start}ms:`, err);
    throw err;
  }
}

// ── Anthropic ────────────────────────────────────────────────────────────────
async function callAnthropic(opts: {
  system?: string;
  messages: Message[];
  model: string;
  temperature: number;
  maxTokens: number;
  tools?: AnthropicTool[];
}): Promise<LLMResponse> {
  const client = getAnthropicClient();

  const anthropicMessages = opts.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

  const params: Anthropic.MessageCreateParams = {
    model: opts.model,
    max_tokens: opts.maxTokens,
    temperature: opts.temperature,
    messages: anthropicMessages,
    ...(opts.system && { system: opts.system }),
    ...(opts.tools && { tools: opts.tools }),
  };

  const response = await client.messages.create(params);

  const textContent = response.content
    .filter((b) => b.type === "text")
    .map((b) => (b as { type: "text"; text: string }).text)
    .join("\n");

  const toolUseBlocks = response.content.filter((b) => b.type === "tool_use");
  const toolCalls = toolUseBlocks.map((b) => {
    const tb = b as { type: "tool_use"; id: string; name: string; input: Record<string, unknown> };
    return { id: tb.id, name: tb.name, input: tb.input };
  });

  return {
    content: textContent,
    toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    stopReason: response.stop_reason ?? undefined,
  };
}

// ── OpenAI ───────────────────────────────────────────────────────────────────
async function callOpenAI(opts: {
  system?: string;
  messages: Message[];
  model: string;
  temperature: number;
  maxTokens: number;
}): Promise<LLMResponse> {
  const client = getOpenAIClient();

  const openAIMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
  if (opts.system) openAIMessages.push({ role: "system", content: opts.system });

  opts.messages
    .filter((m) => m.role !== "system")
    .forEach((m) => {
      openAIMessages.push({ role: m.role as "user" | "assistant", content: m.content });
    });

  const response = await client.chat.completions.create({
    model: opts.model,
    messages: openAIMessages,
    temperature: opts.temperature,
    max_tokens: opts.maxTokens,
  });

  const choice = response.choices[0];
  return {
    content: choice.message.content || "",
    inputTokens: response.usage?.prompt_tokens ?? 0,
    outputTokens: response.usage?.completion_tokens ?? 0,
    stopReason: choice.finish_reason,
  };
}

// ── Gemini (via REST) ────────────────────────────────────────────────────────
async function callGemini(opts: {
  system?: string;
  messages: Message[];
  model: string;
  temperature: number;
  maxTokens: number;
}): Promise<LLMResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:generateContent?key=${apiKey}`;

  const contents = opts.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    }));

  const body = {
    contents,
    systemInstruction: opts.system ? { parts: [{ text: opts.system }] } : undefined,
    generationConfig: {
      temperature: opts.temperature,
      maxOutputTokens: opts.maxTokens,
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error(`Gemini API error: ${res.status} ${await res.text()}`);

  const data = (await res.json()) as {
    candidates: Array<{ content: { parts: Array<{ text: string }> } }>;
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "";

  return {
    content: text,
    inputTokens: data.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: data.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

// ── Groq (OpenAI-compatible) ─────────────────────────────────────────────────
async function callGroq(opts: {
  system?: string;
  messages: Message[];
  model: string;
  temperature: number;
  maxTokens: number;
}): Promise<LLMResponse> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not set");

  const groqMessages: Array<{ role: string; content: string }> = [];
  if (opts.system) groqMessages.push({ role: "system", content: opts.system });
  opts.messages
    .filter((m) => m.role !== "system")
    .forEach((m) => groqMessages.push({ role: m.role, content: m.content }));

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: opts.model,
      messages: groqMessages,
      temperature: opts.temperature,
      max_tokens: opts.maxTokens,
    }),
  });

  if (!res.ok) throw new Error(`Groq API error: ${res.status} ${await res.text()}`);

  const data = (await res.json()) as {
    choices: Array<{ message: { content: string }; finish_reason: string }>;
    usage?: { prompt_tokens: number; completion_tokens: number };
  };

  return {
    content: data.choices[0].message.content,
    inputTokens: data.usage?.prompt_tokens ?? 0,
    outputTokens: data.usage?.completion_tokens ?? 0,
    stopReason: data.choices[0].finish_reason,
  };
}

// ── Streaming helper ─────────────────────────────────────────────────────────
export async function* streamLLM(opts: LLMCallOptions): AsyncGenerator<string> {
  if (opts.provider !== "anthropic" && opts.provider !== "openai") {
    // Fallback: run non-streaming, yield whole response
    const response = await callLLM(opts);
    yield response.content;
    return;
  }

  if (opts.provider === "anthropic") {
    const client = getAnthropicClient();
    const anthropicMessages = opts.messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

    const stream = await client.messages.stream({
      model: opts.model || DEFAULT_MODELS.anthropic,
      max_tokens: opts.maxTokens || 8192,
      temperature: opts.temperature || 0.7,
      messages: anthropicMessages,
      ...(opts.system && { system: opts.system }),
    });

    for await (const chunk of stream) {
      if (
        chunk.type === "content_block_delta" &&
        chunk.delta.type === "text_delta"
      ) {
        yield chunk.delta.text;
      }
    }
    return;
  }

  if (opts.provider === "openai") {
    const client = getOpenAIClient();
    const openAIMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
    if (opts.system) openAIMessages.push({ role: "system", content: opts.system });
    opts.messages
      .filter((m) => m.role !== "system")
      .forEach((m) =>
        openAIMessages.push({ role: m.role as "user" | "assistant", content: m.content })
      );

    const stream = await client.chat.completions.create({
      model: opts.model || DEFAULT_MODELS.openai,
      messages: openAIMessages,
      temperature: opts.temperature || 0.7,
      max_tokens: opts.maxTokens || 8192,
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content;
      if (delta) yield delta;
    }
  }
}
