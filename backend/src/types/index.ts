// ============================================================
//  Ultra Agent — Core Types
// ============================================================

export type AgentMode =
  | "chat"
  | "research"
  | "deep_research"
  | "code"
  | "debug"
  | "code_review"
  | "refactor"
  | "test_generation"
  | "web_dev"
  | "ui_generation"
  | "api_design"
  | "database_design"
  | "backend_dev"
  | "devops"
  | "data_analysis"
  | "math"
  | "science"
  | "writing"
  | "summarize"
  | "translate"
  | "image_analysis"
  | "pdf_analysis"
  | "file_conversion"
  | "web_scrape"
  | "task_planning"
  | "task_execution"
  | "agent_chain"
  | "autonomous";

export type LLMProvider =
  | "anthropic"
  | "openai"
  | "gemini"
  | "groq"
  | "mistral"
  | "cohere";

export interface Message {
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  toolCallId?: string;
  toolName?: string;
}

export interface AgentRequest {
  mode: AgentMode;
  prompt: string;
  messages?: Message[];
  provider?: LLMProvider;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  files?: UploadedFile[];
  options?: Record<string, unknown>;
  sessionId?: string;
  streaming?: boolean;
}

export interface AgentResponse {
  id: string;
  mode: AgentMode;
  content: string;
  reasoning?: string;
  artifacts?: Artifact[];
  toolCalls?: ToolCall[];
  metadata?: ResponseMetadata;
  usage?: TokenUsage;
  error?: string;
}

export interface Artifact {
  type:
    | "code"
    | "html"
    | "css"
    | "javascript"
    | "typescript"
    | "python"
    | "json"
    | "markdown"
    | "sql"
    | "shell"
    | "file"
    | "diff"
    | "diagram";
  language?: string;
  filename?: string;
  content: string;
  description?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, unknown>;
  output?: string;
  error?: string;
  durationMs?: number;
}

export interface ResponseMetadata {
  model: string;
  provider: LLMProvider;
  durationMs: number;
  searchQueries?: string[];
  sourcesUsed?: Source[];
  stepsCompleted?: string[];
  taskBreakdown?: TaskStep[];
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
}

export interface Source {
  title: string;
  url: string;
  snippet?: string;
  publishedAt?: string;
  relevanceScore?: number;
}

export interface TaskStep {
  id: string;
  description: string;
  status: "pending" | "running" | "done" | "failed";
  result?: string;
  durationMs?: number;
}

export interface UploadedFile {
  fieldname: string;
  originalname: string;
  mimetype: string;
  size: number;
  path: string;
  buffer?: Buffer;
}

export interface ResearchResult {
  query: string;
  summary: string;
  sources: Source[];
  keyFindings: string[];
  relatedTopics: string[];
  citations: string[];
}

export interface CodeExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  durationMs: number;
  language: string;
  error?: string;
}

export interface WebScrapeResult {
  url: string;
  title: string;
  content: string;
  links: string[];
  images: string[];
  metadata: Record<string, string>;
}

export interface DatabaseSchema {
  tables: TableDefinition[];
  relationships: Relationship[];
  indexes: IndexDefinition[];
}

export interface TableDefinition {
  name: string;
  columns: ColumnDefinition[];
  primaryKey: string[];
}

export interface ColumnDefinition {
  name: string;
  type: string;
  nullable: boolean;
  defaultValue?: string;
  unique?: boolean;
}

export interface Relationship {
  from: string;
  to: string;
  type: "one-to-one" | "one-to-many" | "many-to-many";
  foreignKey: string;
}

export interface IndexDefinition {
  table: string;
  columns: string[];
  unique: boolean;
  name: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  mode: AgentMode;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  priority: "low" | "medium" | "high" | "critical";
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  result?: AgentResponse;
  error?: string;
  subtasks?: Task[];
  dependsOn?: string[];
  sessionId: string;
  progress?: number;
}

export interface Session {
  id: string;
  messages: Message[];
  mode: AgentMode;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, unknown>;
}
