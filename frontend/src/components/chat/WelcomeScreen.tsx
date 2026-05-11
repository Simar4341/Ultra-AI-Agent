import { useAgentStore } from "../../store/agentStore";
import { MODES, MODES_BY_CATEGORY, MODE_CATEGORIES } from "../../config/modes";
import { Sparkles } from "lucide-react";
import type { AgentMode } from "../../store/agentStore";

export function WelcomeScreen() {
  const { createSession, setActiveMode } = useAgentStore();

  const handleModeSelect = (mode: AgentMode) => {
    setActiveMode(mode);
    createSession(mode);
  };

  const featured = MODES.filter((m) =>
    ["chat", "code", "research", "web_dev", "data_analysis", "autonomous"].includes(m.id)
  );

  return (
    <div className="flex flex-col items-center justify-start h-full overflow-y-auto pt-12 pb-8 px-6">
      {/* Hero */}
      <div className="text-center mb-10 animate-fade-in">
        <div className="flex items-center justify-center mb-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent-500 to-violet-700
            flex items-center justify-center shadow-2xl shadow-accent-500/20">
            <Sparkles size={26} className="text-white" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Ultra Agent</h1>
        <p className="text-zinc-400 text-base max-w-md">
          A unified AI powerhouse — research, code, build, analyze, write. All in one place.
        </p>
      </div>

      {/* Featured modes */}
      <div className="w-full max-w-2xl mb-8">
        <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 text-center">
          Start with
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {featured.map((mode) => {
            const Icon = mode.icon;
            return (
              <button
                key={mode.id}
                onClick={() => handleModeSelect(mode.id)}
                className="flex flex-col items-start gap-2 p-4 rounded-xl
                  bg-surface-900 border border-surface-800
                  hover:border-accent-600/50 hover:bg-surface-800
                  transition-all duration-200 group text-left"
              >
                <div className={`${mode.color} group-hover:scale-110 transition-transform duration-200`}>
                  <Icon size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{mode.label}</p>
                  <p className="text-xs text-zinc-500 leading-snug mt-0.5 line-clamp-2">
                    {mode.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* All categories */}
      <div className="w-full max-w-2xl">
        <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-4 text-center">
          All {MODES.length} capabilities
        </p>
        <div className="space-y-4">
          {MODE_CATEGORIES.map((category) => {
            const modes = MODES_BY_CATEGORY[category];
            if (!modes?.length) return null;
            return (
              <div key={category}>
                <p className="text-xs font-medium text-zinc-600 mb-2">{category}</p>
                <div className="flex flex-wrap gap-2">
                  {modes.map((mode) => {
                    const Icon = mode.icon;
                    return (
                      <button
                        key={mode.id}
                        onClick={() => handleModeSelect(mode.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full
                          bg-surface-900 border border-surface-800 text-zinc-400
                          hover:text-white hover:border-surface-600 hover:bg-surface-800
                          transition-all duration-150 text-xs"
                      >
                        <Icon size={11} className={mode.color} />
                        {mode.shortLabel}
                        {mode.badge && (
                          <span className="text-[9px] bg-surface-700 px-1 rounded text-zinc-500">
                            {mode.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
