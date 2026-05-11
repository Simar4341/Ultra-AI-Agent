import { useState } from "react";
import { useAgentStore } from "../../store/agentStore";
import { MODES_BY_CATEGORY, getModeById } from "../../config/modes";
import {
  Plus, Trash2, Settings, ChevronDown, ChevronRight,
  Sparkles, MessageSquare,
} from "lucide-react";
import toast from "react-hot-toast";

export function Sidebar() {
  const {
    sessions, activeSessionId, activeMode,
    createSession, deleteSession, setActiveSession,
    setSettingsOpen, setActiveMode,
  } = useAgentStore();

  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({
    General: true, Code: true,
  });

  const toggleCategory = (cat: string) =>
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));

  const handleNewChat = (mode = activeMode) => {
    const session = createSession(mode);
    toast.success(`New ${getModeById(mode).label} session`);
    return session;
  };

  return (
    <div className="flex flex-col h-full bg-surface-950">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-surface-800">
        <div className="w-7 h-7 rounded-lg bg-accent-600 flex items-center justify-center flex-shrink-0">
          <Sparkles size={14} className="text-white" />
        </div>
        <span className="font-bold text-white text-sm tracking-tight">Ultra Agent</span>
      </div>

      {/* New Chat button */}
      <div className="px-3 py-3">
        <button
          onClick={() => handleNewChat()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg
            bg-accent-600 hover:bg-accent-500 text-white text-sm font-medium
            transition-all duration-200"
        >
          <Plus size={15} />
          New Chat
        </button>
      </div>

      {/* Mode picker */}
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        <div className="mb-3">
          <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider px-2 mb-2">
            Modes
          </p>
          {Object.entries(MODES_BY_CATEGORY).map(([category, modes]) => (
            <div key={category} className="mb-1">
              <button
                onClick={() => toggleCategory(category)}
                className="w-full flex items-center justify-between px-2 py-1.5 rounded-md
                  text-xs font-medium text-zinc-500 hover:text-zinc-300 hover:bg-surface-800
                  transition-all duration-150"
              >
                <span>{category}</span>
                {expandedCategories[category]
                  ? <ChevronDown size={12} />
                  : <ChevronRight size={12} />}
              </button>
              {expandedCategories[category] && (
                <div className="ml-1">
                  {modes.map((mode) => {
                    const Icon = mode.icon;
                    const isActive = activeMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        onClick={() => {
                          setActiveMode(mode.id);
                          handleNewChat(mode.id);
                        }}
                        className={`
                          w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-left
                          text-xs transition-all duration-150 group
                          ${isActive
                            ? "bg-accent-600/20 text-accent-400"
                            : "text-zinc-400 hover:text-zinc-200 hover:bg-surface-800"}
                        `}
                      >
                        <Icon size={13} className={isActive ? "text-accent-400" : mode.color} />
                        <span className="truncate">{mode.shortLabel}</span>
                        {mode.badge && (
                          <span className="ml-auto text-[10px] bg-surface-700 text-zinc-400 px-1.5 py-0.5 rounded">
                            {mode.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Recent sessions */}
        {sessions.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider px-2 mb-2 mt-4">
              Recent
            </p>
            {sessions.slice(0, 20).map((session) => {
              const modeInfo = getModeById(session.mode);
              const Icon = modeInfo.icon;
              const isActive = session.id === activeSessionId;

              return (
                <div
                  key={session.id}
                  className={`
                    group flex items-center gap-2 px-2.5 py-2 rounded-md cursor-pointer mb-0.5
                    transition-all duration-150
                    ${isActive
                      ? "bg-surface-800 text-white"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-surface-900"}
                  `}
                  onClick={() => setActiveSession(session.id)}
                >
                  <Icon size={13} className={modeInfo.color} />
                  <span className="flex-1 text-xs truncate">{session.title}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSession(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 text-zinc-600
                      hover:text-red-400 transition-all p-0.5 rounded"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom settings */}
      <div className="px-3 py-3 border-t border-surface-800">
        <button
          onClick={() => setSettingsOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg
            text-zinc-400 hover:text-white hover:bg-surface-800
            text-sm transition-all duration-150"
        >
          <Settings size={15} />
          Settings
        </button>
      </div>
    </div>
  );
}
