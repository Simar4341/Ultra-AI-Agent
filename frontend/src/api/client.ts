import axios from "axios";
import type { AgentMode, LLMProvider, Message, Artifact } from "../store/agentStore";

const api = axios.create({
  baseURL: "/api",
  timeout: 120000,
});

export interface AgentRunRequest {
  mode: AgentMode;
  prompt: string;
  messages?: Array<{ role: string; content: string }>;
  provider?: LLMProvider;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  options?: Record<string, unknown>;
  sessionId?: string;
}

export interface AgentRunResponse {
  id: string;
  mode: AgentMode;
  content: string;
  artifacts?: Artifact[];
  metadata?: {
    model: string;
    provider: LLMProvider;
    durationMs: number;
    sourcesUsed?: Array<{ title: string; url: string; snippet?: string }>;
    stepsCompleted?: string[];
    taskBreakdown?: Array<{ id: string; description: string; status: string }>;
  };
  usage?: { inputTokens: number; outputTokens: number; totalTokens: number };
  error?: string;
}

export interface ModeInfo {
  id: AgentMode;
  label: string;
  category: string;
  description: string;
}

// ── Agent API ─────────────────────────────────────────────────────────────────
export const agentApi = {
  run: (req: AgentRunRequest) =>
    api.post<AgentRunResponse>("/agent/run", req).then((r) => r.data),

  getModes: () =>
    api.get<{ modes: ModeInfo[] }>("/agent/modes").then((r) => r.data.modes),

  health: () =>
    api.get<{ status: string; uptime: number }>("/health").then((r) => r.data),
};

// ── Chat / Session API ────────────────────────────────────────────────────────
export const chatApi = {
  createSession: (mode: AgentMode) =>
    api.post<{ id: string; mode: string }>("/chat/sessions", { mode }).then((r) => r.data),

  getSessions: () =>
    api.get<Array<{ id: string; mode: string; created_at: string; updated_at: string }>>("/chat/sessions").then((r) => r.data),

  sendMessage: (
    sessionId: string,
    content: string,
    provider: LLMProvider
  ) =>
    api
      .post<{
        userMessage: Message;
        assistantMessage: Message;
        artifacts?: Artifact[];
        metadata?: AgentRunResponse["metadata"];
        usage?: AgentRunResponse["usage"];
      }>(`/chat/sessions/${sessionId}/messages`, { content, provider })
      .then((r) => r.data),

  deleteSession: (id: string) =>
    api.delete(`/chat/sessions/${id}`).then((r) => r.data),
};

// ── Research API ──────────────────────────────────────────────────────────────
export const researchApi = {
  search: (query: string, maxResults = 8) =>
    api
      .post<{ query: string; results: Array<{ title: string; url: string; snippet?: string }> }>(
        "/research/search",
        { query, maxResults }
      )
      .then((r) => r.data),

  scrape: (url: string) =>
    api.post<{ url: string; content: string; length: number }>("/research/scrape", { url }).then((r) => r.data),
};

// ── Code API ──────────────────────────────────────────────────────────────────
export const codeApi = {
  execute: (code: string, language: string) =>
    api
      .post<{ stdout: string; stderr: string; exitCode: number }>("/code/execute", { code, language })
      .then((r) => r.data),

  extract: (content: string) =>
    api.post<{ artifacts: Artifact[] }>("/code/extract", { content }).then((r) => r.data),
};

// ── File API ──────────────────────────────────────────────────────────────────
export const fileApi = {
  upload: (files: File[]) => {
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    return api
      .post<{
        uploaded: Array<{
          id: string;
          filename: string;
          originalName: string;
          mimetype: string;
          size: number;
          url: string;
        }>;
      }>("/files/upload", form, { headers: { "Content-Type": "multipart/form-data" } })
      .then((r) => r.data);
  },

  delete: (filename: string) =>
    api.delete(`/files/${filename}`).then((r) => r.data),
};

// ── SSE streaming helper ──────────────────────────────────────────────────────
export function streamAgent(
  req: AgentRunRequest,
  onChunk: (chunk: string) => void,
  onDone: () => void,
  onError: (err: string) => void
): () => void {
  const controller = new AbortController();

  fetch("/api/agent/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6).trim();
            if (data === "[DONE]") { onDone(); return; }
            try {
              const parsed = JSON.parse(data);
              if (parsed.content) onChunk(parsed.content);
              if (parsed.error) onError(parsed.error);
            } catch { /* skip malformed */ }
          }
        }
      }
      onDone();
    })
    .catch((err) => {
      if (err.name !== "AbortError") onError(String(err));
    });

  return () => controller.abort();
}

export default api;
