import { useRef, useEffect } from "react";
import { useAgentStore } from "../../store/agentStore";
import { MODES, MODES_BY_CATEGORY, MODE_CATEGORIES, getModeById } from "../../config/modes";
import { ChevronDown } from "lucide-react";
import type { AgentMode } from "../../store/agentStore";

interface Props {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

export function ModeSelector({ open, onToggle, onClose }: Props) {
  const { activeMode, setActiveMode, getActiveSession, updateSessionTitle } = useAgentStore();
  const ref = useRef<HTMLDivElement>(null);
  const currentMode = getModeById(activeMode);
  const Icon = currentMode.icon;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    if (open) document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onClose]);

  const handleSelect = (mode: AgentMode) => {
    setActiveMode(mode);
    const session = getActiveSession();
    if (session && session.messages.length === 0) {
      updateSessionTitle(session.id, `${getModeById(mode).label} session`);
    }
    onClose();
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={onToggle}
        className={`
          flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs
          transition-all duration-150
          ${open
            ? "border-accent-500 bg-accent-600/10 text-accent-400"
            : "border-surface-700 bg-surface-900 text-zinc-400 hover:border-surface-600 hover:text-zinc-200"}
        `}
      >
        <Icon size={11} className={currentMode.color} />
        <span>{currentMode.shortLabel}</span>
        <ChevronDown size={10} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute bottom-full mb-2 left-0 z-50 w-72 bg-surface-900 border border-surface-700
          rounded-2xl shadow-2xl shadow-black/50 overflow-hidden animate-slide-up">
          <div className="p-2 max-h-80 overflow-y-auto">
            {MODE_CATEGORIES.map((category) => {
              const modes = MODES_BY_CATEGORY[category];
              if (!modes?.length) return null;
              return (
                <div key={category} className="mb-2">
                  <p className="text-[10px] font-semibold text-zinc-600 uppercase tracking-wider px-2 py-1">
                    {category}
                  </p>
                  {modes.map((mode) => {
                    const ModeIcon = mode.icon;
                    const isActive = activeMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        onClick={() => handleSelect(mode.id)}
                        className={`
                          w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left
                          transition-all duration-100
                          ${isActive
                            ? "bg-accent-600/20 text-accent-300"
                            : "text-zinc-400 hover:bg-surface-800 hover:text-zinc-200"}
                        `}
                      >
                        <ModeIcon size={13} className={isActive ? "text-accent-400" : mode.color} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium truncate">{mode.label}</span>
                            {mode.badge && (
                              <span className="text-[9px] bg-surface-700 px-1 py-0.5 rounded text-zinc-500">
                                {mode.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-zinc-600 truncate">{mode.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
