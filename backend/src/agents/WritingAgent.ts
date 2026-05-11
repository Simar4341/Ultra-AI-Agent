// ============================================================
//  Writing / Summarization / Translation Agent
// ============================================================
import { callLLM } from "../config/llm";
import type { AgentRequest, AgentResponse, LLMProvider } from "../types";

export class WritingAgent {
  // ── General Writing ───────────────────────────────────────────────────────
  async write(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const options = (req.options || {}) as Record<string, string>;
    const tone = options.tone || "professional";
    const format = options.format || "article";
    const length = options.length || "medium";

    const system = `You are a world-class writer and content creator.
Write compelling, high-quality ${format} content.
Tone: ${tone}
Length: ${length} (short: ~300 words, medium: ~800 words, long: ~2000+ words)

Writing standards:
- Clear, engaging prose with strong opening hooks
- Logical structure and flow
- Varied sentence length and rhythm
- Concrete examples and specifics over vague generalities
- Strong conclusion with call to action or takeaway
- SEO-friendly headings (for articles/blogs)

Formats you can produce: article, blog post, email, essay, report,
story, poem, script, press release, proposal, cover letter, biography, 
technical writing, marketing copy, social media post, speech.`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: req.prompt },
      ],
      temperature: req.temperature ?? 0.7,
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

  // ── Summarization ─────────────────────────────────────────────────────────
  async summarize(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const options = (req.options || {}) as Record<string, string>;
    const style = options.style || "bullets"; // bullets | paragraph | executive

    const styleInstructions: Record<string, string> = {
      bullets: "Provide a bulleted list of key points (5-10 bullets). Each bullet should be a complete, informative sentence.",
      paragraph: "Write a concise 2-3 paragraph summary covering main themes, key arguments, and conclusions.",
      executive: `Provide an executive summary with:
- **One-line summary** (TL;DR)
- **Key Points** (3-5 bullets)
- **Important Details**
- **Action Items / Next Steps** (if applicable)`,
      comprehensive: `Provide a comprehensive summary with:
- **Overview**
- **Main Themes / Arguments**
- **Supporting Evidence**
- **Conclusions**
- **Implications**`,
    };

    const system = `You are a summarization expert.
Extract the most important information from the provided text.
${styleInstructions[style] || styleInstructions.bullets}

Principles:
- Preserve the author's intent and key message
- Don't add information not in the original
- Maintain appropriate level of technical detail
- Be concise but not at the expense of accuracy`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: `Summarize the following:\n\n${req.prompt}` },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 2048,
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

  // ── Translation ───────────────────────────────────────────────────────────
  async translate(req: AgentRequest, id: string, provider: LLMProvider): Promise<AgentResponse> {
    const options = (req.options || {}) as Record<string, string>;
    const targetLang = options.targetLanguage || "English";
    const sourceLang = options.sourceLanguage || "auto-detect";
    const style = options.translationStyle || "natural";

    const system = `You are an expert translator with native-level proficiency in dozens of languages.
Source language: ${sourceLang}
Target language: ${targetLang}
Translation style: ${style} (natural = idiomatic, formal = professional/literal, technical = domain-specific)

Translation guidelines:
- Preserve meaning, tone, and intent
- Use natural target language expressions (not word-for-word)
- Maintain formatting (paragraphs, lists, code)
- Handle idioms appropriately
- Note untranslatable cultural references with explanation
- For technical content, preserve technical terms or provide the standard target-language equivalent

Provide:
1. The translation
2. Notes on any difficult passages or cultural adaptations (if any)`;

    const response = await callLLM({
      provider,
      system,
      messages: [
        ...(req.messages || []),
        { role: "user", content: `Translate to ${targetLang}:\n\n${req.prompt}` },
      ],
      temperature: 0.2,
      maxTokens: req.maxTokens ?? 8192,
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
}
