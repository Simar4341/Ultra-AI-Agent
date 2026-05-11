// ============================================================
//  Research Agent — Web search, scraping, deep research
// ============================================================
import { callLLM } from "../config/llm";
import { logger } from "../utils/logger";
import type { AgentRequest, AgentResponse, LLMProvider, Source } from "../types";

export class ResearchAgent {
  // ── Quick one-shot search summary ────────────────────────────────────────
  async quickSearch(query: string): Promise<string> {
    try {
      const results = await this.webSearch(query);
      return results.map((r, i) => `${i + 1}. ${r.title}\n${r.snippet}\n${r.url}`).join("\n\n");
    } catch {
      return `No search results available for: ${query}`;
    }
  }

  // ── Standard research ─────────────────────────────────────────────────────
  async research(
    req: AgentRequest,
    id: string,
    provider: LLMProvider
  ): Promise<AgentResponse> {
    const sources = await this.webSearch(req.prompt);
    const context = this.formatSources(sources);

    const response = await callLLM({
      provider,
      system: `You are a research expert. Use the provided search results to answer the query comprehensively.
Always cite your sources with [Source N] notation.
Format your response in well-structured Markdown.`,
      messages: [
        {
          role: "user",
          content: `Query: ${req.prompt}\n\nSearch Results:\n${context}`,
        },
      ],
      temperature: 0.3,
      maxTokens: req.maxTokens ?? 4096,
    });

    return {
      id,
      mode: req.mode,
      content: response.content,
      metadata: {
        model: "",
        provider,
        durationMs: 0,
        sourcesUsed: sources,
        searchQueries: [req.prompt],
      },
      usage: {
        inputTokens: response.inputTokens,
        outputTokens: response.outputTokens,
        totalTokens: response.inputTokens + response.outputTokens,
      },
    };
  }

  // ── Deep multi-step research ──────────────────────────────────────────────
  async deepResearch(
    req: AgentRequest,
    id: string,
    provider: LLMProvider
  ): Promise<AgentResponse> {
    // Step 1: Generate sub-queries
    const subQueryRes = await callLLM({
      provider,
      messages: [
        {
          role: "user",
          content: `Generate 3-5 specific search queries to thoroughly research: "${req.prompt}"
Respond ONLY with a JSON array of strings.`,
        },
      ],
      temperature: 0.4,
      maxTokens: 512,
    });

    let subQueries: string[] = [req.prompt];
    try {
      const match = subQueryRes.content.match(/\[[\s\S]*\]/);
      if (match) subQueries = JSON.parse(match[0]);
    } catch {
      logger.warn("Could not parse sub-queries, using original prompt");
    }

    // Step 2: Search each sub-query
    const allSources: Source[] = [];
    const allResults: string[] = [];

    for (const q of subQueries.slice(0, 5)) {
      const sources = await this.webSearch(q);
      allSources.push(...sources);
      allResults.push(`### Query: ${q}\n\n${this.formatSources(sources)}`);
    }

    // Step 3: Synthesize
    const synthesisRes = await callLLM({
      provider,
      system: `You are a PhD-level research analyst. Synthesize the provided information into a
comprehensive research report. Include:
- Executive Summary
- Key Findings
- Detailed Analysis
- Conflicting Views (if any)
- Conclusions
- References

Use [Source N] citations throughout.`,
      messages: [
        {
          role: "user",
          content: `Research topic: ${req.prompt}\n\n${allResults.join("\n\n---\n\n")}`,
        },
      ],
      temperature: 0.3,
      maxTokens: req.maxTokens ?? 8192,
    });

    return {
      id,
      mode: req.mode,
      content: synthesisRes.content,
      metadata: {
        model: "",
        provider,
        durationMs: 0,
        sourcesUsed: allSources,
        searchQueries: subQueries,
      },
      usage: {
        inputTokens: synthesisRes.inputTokens,
        outputTokens: synthesisRes.outputTokens,
        totalTokens: synthesisRes.inputTokens + synthesisRes.outputTokens,
      },
    };
  }

  // ── Web scrape ─────────────────────────────────────────────────────────────
  async scrapeWeb(
    req: AgentRequest,
    id: string,
    provider: LLMProvider
  ): Promise<AgentResponse> {
    const urlMatch = req.prompt.match(/(https?:\/\/[^\s]+)/);
    const url = urlMatch?.[1];

    let content = "";
    if (url) {
      content = await this.fetchPage(url);
    } else {
      const results = await this.webSearch(req.prompt);
      content = this.formatSources(results);
    }

    const analysisRes = await callLLM({
      provider,
      system: "You are a web content analyst. Extract and summarize the key information from the provided web content.",
      messages: [
        {
          role: "user",
          content: `Analyze this web content${url ? ` from ${url}` : ""}:\n\n${content.slice(0, 12000)}`,
        },
      ],
      temperature: 0.3,
      maxTokens: req.maxTokens ?? 4096,
    });

    return {
      id,
      mode: req.mode,
      content: analysisRes.content,
      metadata: { model: "", provider, durationMs: 0 },
    };
  }

  // ── Web search (Serper → Brave → Tavily → fallback) ───────────────────────
  async webSearch(query: string, maxResults = 8): Promise<Source[]> {
    if (process.env.SERPER_API_KEY) {
      try { return await this.serperSearch(query, maxResults); } catch { /* fallthrough */ }
    }
    if (process.env.BRAVE_SEARCH_API_KEY) {
      try { return await this.braveSearch(query, maxResults); } catch { /* fallthrough */ }
    }
    if (process.env.TAVILY_API_KEY) {
      try { return await this.tavilySearch(query, maxResults); } catch { /* fallthrough */ }
    }
    // Minimal fallback via DuckDuckGo Instant Answer API (no key needed)
    return await this.ddgSearch(query, maxResults);
  }

  private async serperSearch(query: string, maxResults: number): Promise<Source[]> {
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": process.env.SERPER_API_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num: maxResults }),
    });
    if (!res.ok) throw new Error("Serper error");
    const data = (await res.json()) as {
      organic?: Array<{ title: string; link: string; snippet: string; date?: string }>;
    };
    return (data.organic || []).slice(0, maxResults).map((r) => ({
      title: r.title,
      url: r.link,
      snippet: r.snippet,
      publishedAt: r.date,
    }));
  }

  private async braveSearch(query: string, maxResults: number): Promise<Source[]> {
    const params = new URLSearchParams({ q: query, count: String(maxResults) });
    const res = await fetch(`https://api.search.brave.com/res/v1/web/search?${params}`, {
      headers: { "Accept": "application/json", "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY! },
    });
    if (!res.ok) throw new Error("Brave search error");
    const data = (await res.json()) as {
      web?: { results: Array<{ title: string; url: string; description: string; age?: string }> };
    };
    return (data.web?.results || []).map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.description,
      publishedAt: r.age,
    }));
  }

  private async tavilySearch(query: string, maxResults: number): Promise<Source[]> {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: process.env.TAVILY_API_KEY,
        query,
        max_results: maxResults,
        include_answer: false,
      }),
    });
    if (!res.ok) throw new Error("Tavily error");
    const data = (await res.json()) as {
      results: Array<{ title: string; url: string; content: string; published_date?: string; score?: number }>;
    };
    return data.results.map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.content,
      publishedAt: r.published_date,
      relevanceScore: r.score,
    }));
  }

  private async ddgSearch(query: string, _maxResults: number): Promise<Source[]> {
    try {
      const params = new URLSearchParams({ q: query, format: "json" });
      const res = await fetch(`https://api.duckduckgo.com/?${params}`, {
        headers: { "User-Agent": "Ultra-Agent/1.0" },
      });
      if (!res.ok) return [];
      const data = (await res.json()) as {
        RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
        AbstractText?: string;
        AbstractURL?: string;
        AbstractSource?: string;
      };
      const sources: Source[] = [];
      if (data.AbstractText) {
        sources.push({ title: data.AbstractSource || "DuckDuckGo", url: data.AbstractURL || "", snippet: data.AbstractText });
      }
      (data.RelatedTopics || []).slice(0, 5).forEach((t) => {
        if (t.Text && t.FirstURL) {
          sources.push({ title: t.Text.slice(0, 60), url: t.FirstURL, snippet: t.Text });
        }
      });
      return sources;
    } catch {
      return [];
    }
  }

  async fetchPage(url: string): Promise<string> {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; UltraAgent/1.0)" },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return "";
      const html = await res.text();
      // Very basic HTML → text (no dependencies needed here)
      return html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s{2,}/g, " ")
        .trim()
        .slice(0, 15000);
    } catch {
      return "";
    }
  }

  private formatSources(sources: Source[]): string {
    return sources
      .map(
        (s, i) =>
          `[Source ${i + 1}] ${s.title}\nURL: ${s.url}\n${s.snippet || ""}`
      )
      .join("\n\n");
  }
}
