import { useRef, useEffect, useState, useCallback } from "react";
import { useAgentStore } from "../../store/agentStore";
import { streamAgent, agentApi } from "../../api/client";
import { getModeById } from "../../config/modes";
import { MessageBubble } from "./MessageBubble";
import { ChatInput } from "./ChatInput";
import { ModeSelector } from "./ModeSelector";
import toast from "react-hot-toast";
import type { Message } from "../../store/agentStore";

export function ChatPanel() {
  const {
    getActiveSession, activeMode, settings,
    addMessage, updateMessage, updateSessionTitle,
    isLoading, setIsLoading, streamingContent,
    setStreamingContent, appendStreamingContent,
    uploadedFiles, setUploadedFiles,
  } = useAgentStore();

  const session = getActiveSession();
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const [modeSelectorOpen, setModeSelectorOpen] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session?.messages.length, streamingContent]);

  const handleSend = useCallback(
    async (prompt: string) => {
      if (!prompt.trim() || !session || isLoading) return;

      const userMsgId = crypto.randomUUID();
      const assistantMsgId = crypto.randomUUID();
      const now = new Date().toISOString();

      // Add user message
      const userMsg: Message = {
        id: userMsgId,
        role: "user",
        content: prompt,
        createdAt: now,
      };
      addMessage(session.id, userMsg);

      // Auto-update session title from first message
      if (session.messages.length === 0) {
        updateSessionTitle(session.id, prompt.slice(0, 50));
      }

      setIsLoading(true);
      setStreamingContent("");

      const recentMessages = session.messages.slice(-18).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const mode = getModeById(activeMode);
      const useStreaming = settings.streamingEnabled && mode.supportsStreaming;

      // Add placeholder assistant message
      addMessage(session.id, {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        isStreaming: true,
        createdAt: new Date().toISOString(),
      });

      try {
        if (useStreaming) {
          let fullContent = "";
          const cancel = streamAgent(
            {
              mode: activeMode,
              prompt,
              messages: recentMessages,
              provider: settings.provider,
              model: settings.model,
              temperature: settings.temperature,
              maxTokens: settings.maxTokens,
              sessionId: session.id,
            },
            (chunk) => {
              fullContent += chunk;
              appendStreamingContent(chunk);
              updateMessage(session.id, assistantMsgId, { content: fullContent });
            },
            () => {
              updateMessage(session.id, assistantMsgId, {
                content: fullContent,
                isStreaming: false,
              });
              setStreamingContent("");
              setIsLoading(false);
            },
            (err) => {
              toast.error(`Error: ${err}`);
              updateMessage(session.id, assistantMsgId, {
                content: `Error: ${err}`,
                isStreaming: false,
              });
              setIsLoading(false);
            }
          );
          abortRef.current = cancel;
        } else {
          // Non-streaming
          const result = await agentApi.run({
            mode: activeMode,
            prompt,
            messages: recentMessages,
            provider: settings.provider,
            model: settings.model,
            temperature: settings.temperature,
            maxTokens: settings.maxTokens,
            sessionId: session.id,
          });

          updateMessage(session.id, assistantMsgId, {
            content: result.content,
            artifacts: result.artifacts,
            metadata: result.metadata,
            usage: result.usage,
            isStreaming: false,
          });
          setIsLoading(false);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        toast.error(`Request failed: ${msg}`);
        updateMessage(session.id, assistantMsgId, {
          content: `Error: ${msg}`,
          isStreaming: false,
        });
        setIsLoading(false);
      }

      // Clear uploaded files after send
      if (uploadedFiles.length > 0) setUploadedFiles([]);
    },
    [session, isLoading, activeMode, settings, addMessage, updateMessage, updateSessionTitle,
      setIsLoading, setStreamingContent, appendStreamingContent, uploadedFiles, setUploadedFiles]
  );

  const handleStop = () => {
    abortRef.current?.();
    abortRef.current = null;
    setIsLoading(false);
    setStreamingContent("");
    const session = getActiveSession();
    if (session) {
      const lastMsg = session.messages[session.messages.length - 1];
      if (lastMsg?.isStreaming) {
        updateMessage(session.id, lastMsg.id, { isStreaming: false });
      }
    }
  };

  if (!session) return null;

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {session.messages.length === 0 ? (
          <EmptySession mode={activeMode} />
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-1">
            {session.messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input area */}
      <div className="flex-shrink-0 border-t border-surface-800">
        <div className="max-w-3xl mx-auto px-4 py-3">
          {/* Mode selector pill */}
          <div className="flex items-center gap-2 mb-2">
            <ModeSelector
              open={modeSelectorOpen}
              onToggle={() => setModeSelectorOpen(!modeSelectorOpen)}
              onClose={() => setModeSelectorOpen(false)}
            />
          </div>
          <ChatInput
            onSend={handleSend}
            onStop={handleStop}
            isLoading={isLoading}
            placeholder={getModeById(activeMode).placeholder}
          />
        </div>
      </div>
    </div>
  );
}

function EmptySession({ mode }: { mode: string }) {
  const modeInfo = getModeById(mode as never);
  const Icon = modeInfo.icon;
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
      <div className={`mb-4 ${modeInfo.color} opacity-60`}>
        <Icon size={36} />
      </div>
      <h2 className="text-lg font-semibold text-white mb-1">{modeInfo.label}</h2>
      <p className="text-sm text-zinc-500 max-w-sm">{modeInfo.description}</p>
      <p className="text-xs text-zinc-600 mt-3 italic">"{modeInfo.placeholder}"</p>
    </div>
  );
}
