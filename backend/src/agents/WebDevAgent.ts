// ============================================================
//  Web Dev Agent — full-stack, UI, API, DB, DevOps
// ============================================================
import { callLLM } from "../config/llm";
import { CodeAgent } from "./CodeAgent";
import type { AgentRequest, AgentResponse, LLMProvider, Artifact } from "../types";

const codeAgent = new CodeAgent();

export class WebDevAgent {
  // ── Full-stack app builder ────────────────────────────────────────────────
  async buildApp(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a full-stack web developer specializing in modern web applications.
Build complete, production-ready applications.

When building a full-stack app, provide ALL files needed:
- Frontend (React/Vue/Svelte + TypeScript)
- Backend (Express/FastAPI/Hono)
- Database schema
- API routes
- Authentication (if needed)
- Docker/deployment config
- README.md

Structure your response as:
## Architecture Overview
## File Structure
## Implementation (each file in a code block with filename as comment)
## Setup Instructions
## Environment Variables needed`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 16384,
    });

    const artifacts = codeAgent.extractCodeBlocks(response.content);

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

  // ── UI Generation ─────────────────────────────────────────────────────────
  async generateUI(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a world-class UI/UX designer and frontend engineer.
Create beautiful, modern, accessible UI components.

Guidelines:
- Use React + TypeScript + Tailwind CSS by default
- Include proper ARIA attributes for accessibility
- Add hover/focus states and smooth transitions
- Make it responsive (mobile-first)
- Use semantic HTML
- Include TypeScript interfaces for props
- Add JSDoc comments

Provide:
1. The complete component code
2. Usage example
3. Props documentation
4. Any required CSS (if not using Tailwind)`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.4,
      maxTokens: req.maxTokens ?? 8192,
    });

    const artifacts = codeAgent.extractCodeBlocks(response.content);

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

  // ── API Design ────────────────────────────────────────────────────────────
  async designAPI(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are an API architect specializing in RESTful and GraphQL APIs.
Design comprehensive, production-grade APIs.

For REST APIs provide:
- OpenAPI 3.0 specification (YAML)
- Route definitions with HTTP methods
- Request/response schemas with validation rules
- Error responses and status codes
- Authentication scheme
- Rate limiting strategy
- Versioning approach
- Example requests and responses

For GraphQL provide:
- Schema definition
- Resolvers structure
- Mutations and queries
- Subscriptions (if real-time)

Always consider: security, pagination, filtering, sorting.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 8192,
    });

    const artifacts = codeAgent.extractCodeBlocks(response.content);

    // Add OpenAPI spec as separate artifact if detected
    const openApiMatch = response.content.match(/```ya?ml\n([\s\S]*?)```/);
    if (openApiMatch) {
      artifacts.push({
        type: "code",
        language: "yaml",
        filename: "openapi.yaml",
        content: openApiMatch[1],
        description: "OpenAPI 3.0 Specification",
      });
    }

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

  // ── Database Design ───────────────────────────────────────────────────────
  async designDatabase(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a database architect with expertise in SQL and NoSQL systems.
Design efficient, normalized, scalable database schemas.

Provide:
1. **Entity-Relationship Diagram** (text/ASCII representation)
2. **Schema DDL** (SQL CREATE TABLE statements with constraints)
3. **Indexes** (with justification)
4. **Relationships** (foreign keys, junction tables)
5. **Normalization Analysis** (up to 3NF/BCNF)
6. **Performance Considerations** (query patterns, partitioning)
7. **Migration Strategy** (if evolving an existing schema)
8. **Sample Queries** for common operations

Support for: PostgreSQL, MySQL, SQLite, MongoDB (document models).`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 8192,
    });

    const artifacts = codeAgent.extractCodeBlocks(response.content);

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

  // ── Backend Development ───────────────────────────────────────────────────
  async buildBackend(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a senior backend engineer. Build scalable, secure, production-ready backend systems.

Provide complete implementations including:
- Server setup (Express/Fastify/Hono/FastAPI/Gin/etc.)
- Database integration (ORM/query builder)
- Authentication & authorization (JWT/OAuth)
- Input validation & sanitization
- Error handling middleware
- Logging & monitoring hooks
- Rate limiting
- CORS configuration
- Environment variable management
- Docker configuration
- Tests

Follow these principles:
- 12-factor app methodology
- Clean architecture / layered architecture
- Repository pattern for data access
- Service layer for business logic`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 16384,
    });

    const artifacts = codeAgent.extractCodeBlocks(response.content);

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

  // ── DevOps ────────────────────────────────────────────────────────────────
  async buildDevOps(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a senior DevOps/Platform engineer.
Provide complete infrastructure-as-code and CI/CD configurations.

Deliverables (as appropriate):
- **Dockerfile** (multi-stage, optimized)
- **docker-compose.yml** (dev + prod variants)
- **Kubernetes manifests** (Deployment, Service, Ingress, HPA, ConfigMap, Secret)
- **GitHub Actions / GitLab CI pipeline**
- **Terraform / Pulumi IaC** (if cloud infra needed)
- **Nginx / Caddy config** (reverse proxy, SSL)
- **Monitoring setup** (Prometheus + Grafana, or similar)
- **Backup strategies**
- **.env.example** with all required variables

Best practices: least-privilege IAM, secrets management, health checks, graceful shutdown, resource limits.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 10240,
    });

    const artifacts = codeAgent.extractCodeBlocks(response.content);

    // Label Docker/k8s files properly
    artifacts.forEach((a) => {
      if (a.content.includes("FROM ") && !a.filename) a.filename = "Dockerfile";
      if (a.content.includes("apiVersion:") && !a.filename) a.filename = "k8s-manifest.yaml";
    });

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
}
