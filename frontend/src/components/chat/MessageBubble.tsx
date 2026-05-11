import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Copy, Check, ChevronDown, ChevronUp, Download, ExternalLink, User, Sparkles } from "lucide-react";
import type { Message, Artifact } from "../../store/agentStore";

interface Props {
  message: Message;
}

export function MessageBubble({ message }: Props) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex gap-3 py-4 animate-fade-in ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {/* Avatar */}
      <div
        className={`
          flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center mt-0.5
          ${isUser ? "bg-surface-700" : "bg-gradient-to-br from-accent-600 to-violet-700"}
        `}
      >
        {isUser
          ? <User size={13} className="text-zinc-300" />
          : <Sparkles size={13} className="text-white" />
        }
      </div>

      {/* Content */}
      <div className={`flex-1 min-w-0 ${isUser ? "items-end" : "items-start"} flex flex-col gap-2`}>
        {/* Text bubble */}
        <div
          className={`
            max-w-full rounded-2xl px-4 py-3
            ${isUser
              ? "bg-accent-600/20 text-zinc-100 rounded-tr-sm ml-8"
              : "text-zinc-100 rounded-tl-sm"}
          `}
        >
          {message.isStreaming && !message.content ? (
            <TypingIndicator />
          ) : (
            <div className="prose-agent">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{ code: CodeBlock, pre: PreBlock }}
              >
                {message.content || ""}
              </ReactMarkdown>
            </div>
          )}
          {message.isStreaming && message.content && (
            <span className="inline-block w-1.5 h-4 bg-accent-400 ml-0.5 animate-pulse align-middle" />
          )}
        </div>

        {/* Artifacts */}
        {message.artifacts && message.artifacts.length > 0 && (
          <ArtifactList artifacts={message.artifacts} />
        )}

        {/* Sources */}
        {message.metadata?.sourcesUsed && message.metadata.sourcesUsed.length > 0 && (
          <SourcesList sources={message.metadata.sourcesUsed} />
        )}

        {/* Steps */}
        {message.metadata?.stepsCompleted && message.metadata.stepsCompleted.length > 0 && (
          <StepsList steps={message.metadata.stepsCompleted} />
        )}

        {/* Footer meta */}
        {!isUser && (message.usage || message.metadata?.durationMs) && (
          <MessageMeta message={message} />
        )}
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 py-1">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </div>
  );
}

function PreBlock({ children, ...props }: React.HTMLAttributes<HTMLPreElement>) {
  return (
    <div className="code-block-wrapper relative my-3">
      <pre {...props} className="bg-surface-900 border border-surface-800 rounded-xl overflow-auto p-4 text-sm">
        {children}
      </pre>
    </div>
  );
}

function CodeBlock({ className, children, ...props }: React.HTMLAttributes<HTMLElement> & { inline?: boolean }) {
  const [copied, setCopied] = useState(false);
  const isInline = !className;

  if (isInline) {
    return (
      <code className="bg-surface-800 text-emerald-400 px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
        {children}
      </code>
    );
  }

  const handleCopy = () => {
    const text = String(children).replace(/\n$/, "");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      <button
        onClick={handleCopy}
        className="copy-btn absolute right-2 top-2 z-10 p-1.5 rounded-md
          bg-surface-800 hover:bg-surface-700 text-zinc-400 hover:text-white
          transition-all"
        title="Copy code"
      >
        {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
      </button>
      <code className={`${className || ""} font-mono text-sm`} {...props}>
        {children}
      </code>
    </div>
  );
}

function ArtifactList({ artifacts }: { artifacts: Artifact[] }) {
  return (
    <div className="w-full space-y-2 mt-1">
      {artifacts.map((artifact, i) => (
        <ArtifactCard key={i} artifact={artifact} />
      ))}
    </div>
  );
}

function ArtifactCard({ artifact }: { artifact: Artifact }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(artifact.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([artifact.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = artifact.filename || `artifact.${artifact.language || "txt"}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const previewLines = artifact.content.split("\n").slice(0, 8).join("\n");
  const isLong = artifact.content.split("\n").length > 8;

  return (
    <div className="rounded-xl border border-surface-700 bg-surface-900 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-surface-800 border-b border-surface-700">
        <span className="text-xs font-mono text-emerald-400 font-medium">
          {artifact.filename || `${artifact.language || "code"}`}
        </span>
        {artifact.language && (
          <span className="text-[10px] bg-surface-700 text-zinc-500 px-1.5 py-0.5 rounded">
            {artifact.language}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          <button onClick={handleCopy} className="btn-ghost p-1.5 text-xs">
            {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          </button>
          <button onClick={handleDownload} className="btn-ghost p-1.5 text-xs">
            <Download size={12} />
          </button>
          {isLong && (
            <button onClick={() => setExpanded(!expanded)} className="btn-ghost p-1.5 text-xs">
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          )}
        </div>
      </div>
      {/* Code */}
      <pre className="p-3 text-xs font-mono text-zinc-300 overflow-auto max-h-80">
        {expanded || !isLong ? artifact.content : `${previewLines}\n...`}
      </pre>
    </div>
  );
}

function SourcesList({ sources }: { sources: Array<{ title: string; url: string; snippet?: string }> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full">
      <button
        onClick={() => setOpen(!open)}
        className="text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-colors"
      >
        {open ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
        {sources.length} source{sources.length !== 1 ? "s" : ""}
      </button>
      {open && (
        <div className="mt-2 space-y-1.5">
          {sources.map((s, i) => (
            <a
              key={i}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 p-2.5 rounded-lg bg-surface-900 border
                border-surface-800 hover:border-surface-600 transition-all group"
            >
              <ExternalLink size={11} className="text-zinc-500 group-hover:text-accent-400 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-300 truncate">{s.title}</p>
                {s.snippet && (
                  <p className="text-xs text-zinc-600 line-clamp-2 mt-0.5">{s.snippet}</p>
                )}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function StepsList({ steps }: { steps: string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full">
      <button
        onClick={() => setOpen(!open)}
        className="text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-colors"
      >
        {open ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
        {steps.length} steps completed
      </button>
      {open && (
        <div className="mt-2 space-y-1">
          {steps.map((step, i) => (
            <div key={i} className="flex items-center gap-2 text-xs text-zinc-500">
              <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[9px] flex-shrink-0">
                ✓
              </span>
              {step}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageMeta({ message }: { message: Message }) {
  const { settings } = { settings: { showTokenUsage: true, showTimings: true } };
  return (
    <div className="flex items-center gap-3 text-[10px] text-zinc-600">
      {message.metadata?.model && (
        <span>{message.metadata.model}</span>
      )}
      {message.usage && (
        <span>{message.usage.totalTokens.toLocaleString()} tokens</span>
      )}
      {message.metadata?.durationMs && message.metadata.durationMs > 0 && (
        <span>{(message.metadata.durationMs / 1000).toFixed(1)}s</span>
      )}
    </div>
  );
}
