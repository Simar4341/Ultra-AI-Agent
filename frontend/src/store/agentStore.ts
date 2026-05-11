import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AgentMode =
  | "chat" | "research" | "deep_research"
  | "code" | "debug" | "code_review" | "refactor" | "test_generation"
  | "web_dev" | "ui_generation" | "api_design" | "database_design" | "backend_dev" | "devops"
  | "data_analysis" | "math" | "science"
  | "writing" | "summarize" | "translate"
  | "pdf_analysis" | "image_analysis" | "file_conversion"
  | "web_scrape" | "task_planning" | "task_execution" | "agent_chain" | "autonomous";

export type LLMProvider = "anthropic" | "openai" | "gemini" | "groq" | "mistral" | "cohere";

export interface Artifact {
  type: string;
  language?: string;
  filename?: string;
  content: string;
  description?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  artifacts?: Artifact[];
  metadata?: {
    model?: string;
    provider?: LLMProvider;
    durationMs?: number;
    sourcesUsed?: Array<{ title: string; url: string; snippet?: string }>;
    stepsCompleted?: string[];
  };
  usage?: { inputTokens: number; outputTokens: number; totalTokens: number };
  createdAt: string;
  isStreaming?: boolean;
}

export interface Session {
  id: string;
  title: string;
  mode: AgentMode;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  provider: LLMProvider;
  model: string;
  temperature: number;
  maxTokens: number;
  streamingEnabled: boolean;
  theme: "dark" | "light";
  fontSize: "sm" | "md" | "lg";
  showTokenUsage: boolean;
  showTimings: boolean;
}

interface AgentStore {
  // Sessions
  sessions: Session[];
  activeSessionId: string | null;

  // UI state
  sidebarOpen: boolean;
  settingsOpen: boolean;
  activeMode: AgentMode;
  isLoading: boolean;
  streamingContent: string;
  uploadedFiles: File[];

  // Settings
  settings: AppSettings;

  // Actions
  createSession: (mode?: AgentMode, title?: string) => Session;
  deleteSession: (id: string) => void;
  setActiveSession: (id: string) => void;
  updateSessionTitle: (id: string, title: string) => void;
  addMessage: (sessionId: string, message: Message) => void;
  updateMessage: (sessionId: string, messageId: string, updates: Partial<Message>) => void;
  clearSession: (id: string) => void;

  setSidebarOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setActiveMode: (mode: AgentMode) => void;
  setIsLoading: (loading: boolean) => void;
  setStreamingContent: (content: string) => void;
  appendStreamingContent: (chunk: string) => void;
  setUploadedFiles: (files: File[]) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;

  getActiveSession: () => Session | null;
}

const DEFAULT_SETTINGS: AppSettings = {
  provider: "anthropic",
  model: "claude-opus-4-5",
  temperature: 0.7,
  maxTokens: 8192,
  streamingEnabled: true,
  theme: "dark",
  fontSize: "md",
  showTokenUsage: true,
  showTimings: true,
};

export const useAgentStore = create<AgentStore>()(
  persist(
    (set, get) => ({
      sessions: [],
      activeSessionId: null,
      sidebarOpen: true,
      settingsOpen: false,
      activeMode: "chat",
      isLoading: false,
      streamingContent: "",
      uploadedFiles: [],
      settings: DEFAULT_SETTINGS,

      createSession: (mode = "chat", title?) => {
        const id = crypto.randomUUID();
        const session: Session = {
          id,
          title: title || `New ${mode} session`,
          mode,
          messages: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((s) => ({ sessions: [session, ...s.sessions], activeSessionId: id, activeMode: mode }));
        return session;
      },

      deleteSession: (id) =>
        set((s) => ({
          sessions: s.sessions.filter((s) => s.id !== id),
          activeSessionId: s.activeSessionId === id ? (s.sessions[0]?.id ?? null) : s.activeSessionId,
        })),

      setActiveSession: (id) =>
        set((s) => {
          const session = s.sessions.find((s) => s.id === id);
          return { activeSessionId: id, activeMode: session?.mode ?? s.activeMode };
        }),

      updateSessionTitle: (id, title) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === id ? { ...sess, title, updatedAt: new Date().toISOString() } : sess
          ),
        })),

      addMessage: (sessionId, message) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId
              ? { ...sess, messages: [...sess.messages, message], updatedAt: new Date().toISOString() }
              : sess
          ),
        })),

      updateMessage: (sessionId, messageId, updates) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === sessionId
              ? {
                  ...sess,
                  messages: sess.messages.map((m) =>
                    m.id === messageId ? { ...m, ...updates } : m
                  ),
                }
              : sess
          ),
        })),

      clearSession: (id) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === id ? { ...sess, messages: [], updatedAt: new Date().toISOString() } : sess
          ),
        })),

      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
      setActiveMode: (mode) => set({ activeMode: mode }),
      setIsLoading: (loading) => set({ isLoading: loading }),
      setStreamingContent: (content) => set({ streamingContent: content }),
      appendStreamingContent: (chunk) =>
        set((s) => ({ streamingContent: s.streamingContent + chunk })),
      setUploadedFiles: (files) => set({ uploadedFiles: files }),
      updateSettings: (settings) =>
        set((s) => ({ settings: { ...s.settings, ...settings } })),

      getActiveSession: () => {
        const { sessions, activeSessionId } = get();
        return sessions.find((s) => s.id === activeSessionId) ?? null;
      },
    }),
    {
      name: "ultra-agent-store",
      partialize: (s) => ({
        sessions: s.sessions,
        activeSessionId: s.activeSessionId,
        settings: s.settings,
        activeMode: s.activeMode,
      }),
    }
  )
);
