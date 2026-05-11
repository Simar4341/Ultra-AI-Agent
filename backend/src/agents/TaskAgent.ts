// ============================================================
//  Task Agent — planning, breakdown, execution
// ============================================================
import { v4 as uuidv4 } from "uuid";
import { callLLM } from "../config/llm";
import { getDb } from "../config/database";
import { logger } from "../utils/logger";
import type { AgentRequest, AgentResponse, LLMProvider, Task, TaskStep } from "../types";

export class TaskAgent {
  // ── Plan tasks ────────────────────────────────────────────────────────────
  async planTasks(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are an expert project manager and task planner.
Break down the provided goal into a structured, actionable plan.

Provide:
1. **Goal Statement** — restate the goal clearly
2. **Task Breakdown** — hierarchical list of tasks/subtasks
3. **Dependencies** — which tasks depend on others
4. **Time Estimates** — realistic duration for each task
5. **Resources Needed** — tools, skills, people
6. **Risk Assessment** — potential blockers and mitigation
7. **Success Criteria** — how to know when each task is done
8. **Execution Order** — recommended sequence (critical path)

Format as structured Markdown with checkboxes [ ] for tasks.
Also provide the plan as a JSON object at the end.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: `Plan this goal: ${req.prompt}` },
      ],
      temperature: 0.3,
      maxTokens: req.maxTokens ?? 6144,
    });

    // Parse and save tasks to DB
    const taskBreakdown = this.extractTasksFromResponse(response.content, req.sessionId || id);
    this.saveTasks(taskBreakdown);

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
        model: "",
        provider,
        durationMs: 0,
        taskBreakdown: taskBreakdown.map((t) => ({
          id: t.id,
          description: t.title,
          status: "pending" as const,
        })),
      },
    };
  }

  // ── Execute tasks ─────────────────────────────────────────────────────────
  async executeTasks(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const system = `You are an autonomous task executor.
Execute the provided tasks one by one, reporting results.

For each task:
1. State what you're doing
2. Execute it (provide code, research, analysis, etc.)
3. Report the result
4. Note any blockers or deviations

Be thorough, methodical, and report progress clearly.`;

    const steps: TaskStep[] = [];
    const messages = [
      ...(req.messages || []),
      { role: "user" as const, content: `Execute these tasks:\n${req.prompt}` },
    ];

    const response = await callLLM({
      provider,
      system,
      messages,
      temperature: 0.3,
      maxTokens: req.maxTokens ?? 8192,
    });

    // Parse steps from response
    const stepMatches = response.content.match(/###?\s+(?:Task|Step)\s+\d+[:\s]+(.+)/g) || [];
    stepMatches.forEach((match, i) => {
      steps.push({
        id: `step-${i + 1}`,
        description: match.replace(/###?\s+(?:Task|Step)\s+\d+[:\s]+/, "").trim(),
        status: "done",
      });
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
        model: "",
        provider,
        durationMs: 0,
        stepsCompleted: steps.map((s) => s.description),
        taskBreakdown: steps,
      },
    };
  }

  // ── Get all tasks for a session ───────────────────────────────────────────
  getSessionTasks(sessionId: string): Task[] {
    try {
      const db = getDb();
      const rows = db.prepare(
        "SELECT * FROM tasks WHERE session_id = ? ORDER BY created_at DESC"
      ).all(sessionId) as Array<Record<string, unknown>>;

      return rows.map((r) => this.rowToTask(r));
    } catch {
      return [];
    }
  }

  // ── Update task status ────────────────────────────────────────────────────
  updateTaskStatus(taskId: string, status: Task["status"], result?: string): void {
    try {
      const db = getDb();
      db.prepare(
        `UPDATE tasks SET status = ?, result = ?, ${status === "running" ? "started_at" : "completed_at"} = datetime('now') WHERE id = ?`
      ).run(status, result ? JSON.stringify({ content: result }) : null, taskId);
    } catch (err) {
      logger.error("Failed to update task:", err);
    }
  }

  private extractTasksFromResponse(content: string, sessionId: string): Task[] {
    const tasks: Task[] = [];
    const lines = content.split("\n");

    lines.forEach((line) => {
      const match = line.match(/^[-*]\s+\[[ x]\]\s+(.+)/);
      if (match) {
        tasks.push({
          id: uuidv4(),
          sessionId,
          title: match[1].trim(),
          description: match[1].trim(),
          mode: "task_execution",
          status: "queued",
          priority: "medium",
          createdAt: new Date().toISOString(),
          subtasks: [],
          dependsOn: [],
        });
      }
    });

    return tasks;
  }

  private saveTasks(tasks: Task[]): void {
    try {
      const db = getDb();
      const stmt = db.prepare(
        `INSERT OR IGNORE INTO tasks (id, session_id, title, description, mode, status, priority, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      const insertMany = db.transaction((ts: Task[]) => {
        ts.forEach((t) =>
          stmt.run(t.id, t.sessionId, t.title, t.description, t.mode, t.status, t.priority, t.createdAt)
        );
      });
      insertMany(tasks);
    } catch (err) {
      logger.error("Failed to save tasks:", err);
    }
  }

  private rowToTask(row: Record<string, unknown>): Task {
    return {
      id: row.id as string,
      sessionId: row.session_id as string,
      title: row.title as string,
      description: row.description as string,
      mode: row.mode as Task["mode"],
      status: row.status as Task["status"],
      priority: row.priority as Task["priority"],
      createdAt: row.created_at as string,
      startedAt: row.started_at as string | undefined,
      completedAt: row.completed_at as string | undefined,
      result: row.result ? JSON.parse(row.result as string) : undefined,
      error: row.error as string | undefined,
      progress: (row.progress as number) || 0,
    };
  }
}
