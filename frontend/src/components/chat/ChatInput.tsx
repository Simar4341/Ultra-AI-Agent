import { useState, useRef, useCallback, useEffect } from "react";
import TextareaAutosize from "react-textarea-autosize";
import { Send, Square, Paperclip, X, Image, FileText } from "lucide-react";
import { useAgentStore } from "../../store/agentStore";
import { fileApi } from "../../api/client";
import toast from "react-hot-toast";

interface Props {
  onSend: (prompt: string) => void;
  onStop: () => void;
  isLoading: boolean;
  placeholder?: string;
}

export function ChatInput({ onSend, onStop, isLoading, placeholder }: Props) {
  const [value, setValue] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { uploadedFiles, setUploadedFiles } = useAgentStore();

  const handleSend = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue("");
  }, [value, isLoading, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArray = Array.from(files);
    try {
      await fileApi.upload(fileArray);
      setUploadedFiles([...uploadedFiles, ...fileArray]);
      toast.success(`${fileArray.length} file(s) attached`);
    } catch (err) {
      toast.error("File upload failed");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const removeFile = (index: number) => {
    setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
  };

  return (
    <div
      className={`
        rounded-2xl border transition-all duration-200
        ${dragOver
          ? "border-accent-500 bg-accent-600/5"
          : "border-surface-700 bg-surface-900 hover:border-surface-600"}
        ${isLoading ? "opacity-90" : ""}
      `}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      {/* Attached files */}
      {uploadedFiles.length > 0 && (
        <div className="flex flex-wrap gap-2 px-3 pt-3">
          {uploadedFiles.map((file, i) => {
            const isImage = file.type.startsWith("image/");
            const Icon = isImage ? Image : FileText;
            return (
              <div
                key={i}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg
                  bg-surface-800 border border-surface-700 text-xs text-zinc-300"
              >
                <Icon size={11} className="text-zinc-500" />
                <span className="max-w-[120px] truncate">{file.name}</span>
                <button
                  onClick={() => removeFile(i)}
                  className="ml-1 text-zinc-500 hover:text-red-400 transition-colors"
                >
                  <X size={10} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Textarea */}
      <div className="flex items-end gap-2 px-3 py-2.5">
        <TextareaAutosize
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || "Type a message..."}
          className="flex-1 bg-transparent text-white placeholder-zinc-500 resize-none
            focus:outline-none text-sm leading-relaxed min-h-[24px] max-h-[200px]"
          minRows={1}
          maxRows={8}
          disabled={isLoading}
          autoFocus
        />

        {/* Actions */}
        <div className="flex items-center gap-1 pb-0.5">
          {/* File attach */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-ghost p-2 rounded-lg opacity-60 hover:opacity-100"
            title="Attach file"
          >
            <Paperclip size={15} />
          </button>

          {/* Send / Stop */}
          {isLoading ? (
            <button
              onClick={onStop}
              className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400
                transition-all duration-200"
              title="Stop"
            >
              <Square size={15} />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!value.trim()}
              className="p-2 rounded-lg bg-accent-600 hover:bg-accent-500 text-white
                transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
              title="Send (Enter)"
            >
              <Send size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.pdf,.txt,.csv,.json,.md,.docx,.xlsx"
        className="hidden"
        onChange={(e) => handleFileSelect(e.target.files)}
      />
    </div>
  );
}
