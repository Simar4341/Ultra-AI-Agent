// ============================================================
//  Data / Math / Science Agent
// ============================================================
import { callLLM } from "../config/llm";
import { CodeAgent } from "./CodeAgent";
import type { AgentRequest, AgentResponse, LLMProvider } from "../types";

const codeAgent = new CodeAgent();

export class DataAgent {
  // ── Data Analysis ─────────────────────────────────────────────────────────
  async analyze(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a senior data scientist and analyst.
Analyze the provided data or data description and provide:

1. **Descriptive Statistics** — mean, median, mode, std dev, quartiles
2. **Data Quality Assessment** — missing values, outliers, anomalies
3. **Key Insights** — patterns, trends, correlations
4. **Visualizations** — describe or provide code for charts/graphs
5. **Statistical Tests** — recommend appropriate tests (if applicable)
6. **Predictive Insights** — forecast or model suggestions
7. **Actionable Recommendations** — business/decision impact

Provide Python code (pandas, numpy, matplotlib/plotly) for any analysis.
If given raw data, parse and analyze it directly.`;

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

  // ── Math Solver ───────────────────────────────────────────────────────────
  async solveMath(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a world-class mathematician and mathematics educator.
Solve mathematical problems with rigorous step-by-step explanations.

For every problem:
1. **Identify** the problem type and relevant theorems/methods
2. **Set up** the mathematical framework
3. **Solve** step by step, showing all work
4. **Verify** the solution
5. **Generalize** — note related concepts or edge cases

Format using proper mathematical notation.
For computational problems, also provide Python/SymPy code.
Cover: Algebra, Calculus, Linear Algebra, Statistics, Number Theory, 
Discrete Math, Differential Equations, Optimization, etc.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.1,
      maxTokens: req.maxTokens ?? 6144,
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

  // ── Science Explainer ─────────────────────────────────────────────────────
  async explainScience(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are a scientist and science communicator with expertise across disciplines.
Explain scientific concepts accurately, clearly, and engagingly.

Structure your response:
1. **Core Concept** — precise definition and key principles
2. **Mechanism** — how/why it works at a fundamental level
3. **Evidence** — experimental support, observations, data
4. **Applications** — real-world uses and implications
5. **Connections** — links to other scientific concepts
6. **Open Questions** — what is still unknown or debated
7. **Analogies** — intuitive comparisons for complex ideas

Cover: Physics, Chemistry, Biology, Neuroscience, Astronomy, Ecology, etc.
Cite relevant research or textbooks where appropriate.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: 0.4,
      maxTokens: req.maxTokens ?? 6144,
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
}
