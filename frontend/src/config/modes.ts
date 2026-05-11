import type { AgentMode } from "../store/agentStore";
import {
  MessageCircle, Search, BookOpen, Code, Bug, FileSearch,
  RefreshCw, TestTube, Globe, Layout, Layers, Database,
  Server, Container, BarChart2, Calculator, Atom,
  PenTool, FileText, Languages, FileType, Image,
  FileCog, Globe2, ListTodo, Zap, GitMerge, Bot,
} from "lucide-react";
import type { ComponentType } from "react";

export interface ModeDefinition {
  id: AgentMode;
  label: string;
  shortLabel: string;
  category: string;
  description: string;
  placeholder: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  color: string;
  badge?: string;
  supportsFiles?: boolean;
  supportsStreaming?: boolean;
}

export const MODE_CATEGORIES = [
  "General",
  "Research",
  "Code",
  "Web Dev",
  "Backend",
  "Data",
  "Writing",
  "Files",
  "Agents",
] as const;

export const MODES: ModeDefinition[] = [
  // ── General ────────────────────────────────────────────────────────────────
  {
    id: "chat",
    label: "Chat",
    shortLabel: "Chat",
    category: "General",
    description: "General-purpose conversational AI",
    placeholder: "Ask me anything...",
    icon: MessageCircle,
    color: "text-blue-400",
    supportsStreaming: true,
  },

  // ── Research ───────────────────────────────────────────────────────────────
  {
    id: "research",
    label: "Research",
    shortLabel: "Research",
    category: "Research",
    description: "Web-backed research with citations",
    placeholder: "What do you want to research?",
    icon: Search,
    color: "text-sky-400",
    supportsStreaming: false,
  },
  {
    id: "deep_research",
    label: "Deep Research",
    shortLabel: "Deep Research",
    category: "Research",
    description: "Multi-query comprehensive research report",
    placeholder: "What topic do you want a deep dive on?",
    icon: BookOpen,
    color: "text-sky-500",
    badge: "Pro",
    supportsStreaming: false,
  },
  {
    id: "web_scrape",
    label: "Web Scrape",
    shortLabel: "Scrape",
    category: "Research",
    description: "Extract and analyze content from URLs",
    placeholder: "Paste a URL or describe what to scrape...",
    icon: Globe2,
    color: "text-teal-400",
    supportsStreaming: false,
  },

  // ── Code ───────────────────────────────────────────────────────────────────
  {
    id: "code",
    label: "Code Generation",
    shortLabel: "Code",
    category: "Code",
    description: "Write production-ready code in any language",
    placeholder: "Describe the code you need...",
    icon: Code,
    color: "text-emerald-400",
    supportsStreaming: true,
  },
  {
    id: "debug",
    label: "Debug",
    shortLabel: "Debug",
    category: "Code",
    description: "Find and fix bugs with root cause analysis",
    placeholder: "Paste your buggy code and/or error message...",
    icon: Bug,
    color: "text-red-400",
    supportsStreaming: true,
  },
  {
    id: "code_review",
    label: "Code Review",
    shortLabel: "Review",
    category: "Code",
    description: "Security & quality review with feedback",
    placeholder: "Paste the code you want reviewed...",
    icon: FileSearch,
    color: "text-orange-400",
    supportsStreaming: false,
  },
  {
    id: "refactor",
    label: "Refactor",
    shortLabel: "Refactor",
    category: "Code",
    description: "Improve code quality without changing behavior",
    placeholder: "Paste the code to refactor...",
    icon: RefreshCw,
    color: "text-yellow-400",
    supportsStreaming: false,
  },
  {
    id: "test_generation",
    label: "Write Tests",
    shortLabel: "Tests",
    category: "Code",
    description: "Generate comprehensive test suites",
    placeholder: "Paste the code to test...",
    icon: TestTube,
    color: "text-pink-400",
    supportsStreaming: false,
  },

  // ── Web Dev ────────────────────────────────────────────────────────────────
  {
    id: "web_dev",
    label: "Full-Stack App",
    shortLabel: "Full-Stack",
    category: "Web Dev",
    description: "Build complete web applications",
    placeholder: "Describe the app you want to build...",
    icon: Globe,
    color: "text-violet-400",
    badge: "Full",
    supportsStreaming: true,
  },
  {
    id: "ui_generation",
    label: "UI Components",
    shortLabel: "UI",
    category: "Web Dev",
    description: "Generate React/Vue/HTML UI components",
    placeholder: "Describe the UI component or page...",
    icon: Layout,
    color: "text-purple-400",
    supportsStreaming: true,
  },
  {
    id: "api_design",
    label: "API Design",
    shortLabel: "API",
    category: "Web Dev",
    description: "REST/GraphQL API specification & implementation",
    placeholder: "Describe your API requirements...",
    icon: Layers,
    color: "text-indigo-400",
    supportsStreaming: false,
  },

  // ── Backend ────────────────────────────────────────────────────────────────
  {
    id: "database_design",
    label: "Database Design",
    shortLabel: "Database",
    category: "Backend",
    description: "Schema, migrations, indexes & relationships",
    placeholder: "Describe your data model...",
    icon: Database,
    color: "text-cyan-400",
    supportsStreaming: false,
  },
  {
    id: "backend_dev",
    label: "Backend Dev",
    shortLabel: "Backend",
    category: "Backend",
    description: "Server, auth, middleware & services",
    placeholder: "Describe your backend requirements...",
    icon: Server,
    color: "text-blue-500",
    supportsStreaming: true,
  },
  {
    id: "devops",
    label: "DevOps",
    shortLabel: "DevOps",
    category: "Backend",
    description: "Docker, K8s, CI/CD pipelines & infrastructure",
    placeholder: "Describe your infrastructure needs...",
    icon: Container,
    color: "text-orange-500",
    supportsStreaming: false,
  },

  // ── Data ───────────────────────────────────────────────────────────────────
  {
    id: "data_analysis",
    label: "Data Analysis",
    shortLabel: "Data",
    category: "Data",
    description: "Statistics, insights & visualizations",
    placeholder: "Paste data or describe your analysis...",
    icon: BarChart2,
    color: "text-green-400",
    supportsFiles: true,
    supportsStreaming: false,
  },
  {
    id: "math",
    label: "Math Solver",
    shortLabel: "Math",
    category: "Data",
    description: "Step-by-step math solutions with proofs",
    placeholder: "Enter a math problem...",
    icon: Calculator,
    color: "text-lime-400",
    supportsStreaming: false,
  },
  {
    id: "science",
    label: "Science",
    shortLabel: "Science",
    category: "Data",
    description: "Scientific explanations with evidence",
    placeholder: "Ask a science question...",
    icon: Atom,
    color: "text-teal-500",
    supportsStreaming: false,
  },

  // ── Writing ────────────────────────────────────────────────────────────────
  {
    id: "writing",
    label: "Writing",
    shortLabel: "Write",
    category: "Writing",
    description: "Articles, blogs, essays, stories & more",
    placeholder: "What do you want to write?",
    icon: PenTool,
    color: "text-rose-400",
    supportsStreaming: true,
  },
  {
    id: "summarize",
    label: "Summarize",
    shortLabel: "Summarize",
    category: "Writing",
    description: "Extract key information concisely",
    placeholder: "Paste text to summarize...",
    icon: FileText,
    color: "text-amber-400",
    supportsStreaming: false,
    supportsFiles: true,
  },
  {
    id: "translate",
    label: "Translate",
    shortLabel: "Translate",
    category: "Writing",
    description: "Translate between 100+ languages",
    placeholder: "Paste text to translate...",
    icon: Languages,
    color: "text-fuchsia-400",
    supportsStreaming: false,
  },

  // ── Files ──────────────────────────────────────────────────────────────────
  {
    id: "pdf_analysis",
    label: "PDF Analysis",
    shortLabel: "PDF",
    category: "Files",
    description: "Extract and analyze document content",
    placeholder: "Upload a PDF or paste text to analyze...",
    icon: FileType,
    color: "text-red-500",
    supportsFiles: true,
    supportsStreaming: false,
  },
  {
    id: "image_analysis",
    label: "Image Analysis",
    shortLabel: "Vision",
    category: "Files",
    description: "Vision AI — describe, OCR, analyze images",
    placeholder: "Upload an image or describe what to analyze...",
    icon: Image,
    color: "text-pink-500",
    supportsFiles: true,
    supportsStreaming: false,
  },
  {
    id: "file_conversion",
    label: "File Conversion",
    shortLabel: "Convert",
    category: "Files",
    description: "Convert between formats (JSON↔YAML, MD↔HTML...)",
    placeholder: "Paste content and describe the conversion...",
    icon: FileCog,
    color: "text-zinc-400",
    supportsFiles: true,
    supportsStreaming: false,
  },

  // ── Agents ─────────────────────────────────────────────────────────────────
  {
    id: "task_planning",
    label: "Task Planning",
    shortLabel: "Plan",
    category: "Agents",
    description: "Break goals into structured task plans",
    placeholder: "What goal do you want to plan?",
    icon: ListTodo,
    color: "text-violet-500",
    supportsStreaming: false,
  },
  {
    id: "task_execution",
    label: "Task Execution",
    shortLabel: "Execute",
    category: "Agents",
    description: "Execute multi-step plans autonomously",
    placeholder: "Describe the tasks to execute...",
    icon: Zap,
    color: "text-yellow-500",
    badge: "Auto",
    supportsStreaming: false,
  },
  {
    id: "agent_chain",
    label: "Agent Chain",
    shortLabel: "Chain",
    category: "Agents",
    description: "Decompose and chain specialized agents",
    placeholder: "Describe a complex task to decompose...",
    icon: GitMerge,
    color: "text-orange-400",
    badge: "Multi",
    supportsStreaming: false,
  },
  {
    id: "autonomous",
    label: "Autonomous Agent",
    shortLabel: "Auto",
    category: "Agents",
    description: "Self-directed iterative execution",
    placeholder: "Describe what you want the agent to accomplish...",
    icon: Bot,
    color: "text-accent-400",
    badge: "🤖",
    supportsStreaming: true,
  },
];

export const MODES_BY_CATEGORY = MODE_CATEGORIES.reduce((acc, cat) => {
  acc[cat] = MODES.filter((m) => m.category === cat);
  return acc;
}, {} as Record<string, ModeDefinition[]>);

export function getModeById(id: AgentMode): ModeDefinition {
  return MODES.find((m) => m.id === id) ?? MODES[0];
}

export const PROVIDER_LABELS: Record<string, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  gemini: "Google Gemini",
  groq: "Groq",
  mistral: "Mistral",
  cohere: "Cohere",
};

export const PROVIDER_MODELS: Record<string, string[]> = {
  anthropic: ["claude-opus-4-5", "claude-sonnet-4-5", "claude-haiku-4-5-20251001"],
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "o1-preview", "o1-mini"],
  gemini: ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-2.0-flash"],
  groq: ["llama-3.1-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768", "gemma2-9b-it"],
  mistral: ["mistral-large-latest", "mistral-medium-latest", "mistral-small-latest"],
  cohere: ["command-r-plus", "command-r"],
};
