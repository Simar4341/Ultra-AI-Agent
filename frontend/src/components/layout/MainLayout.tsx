import { useAgentStore } from "../../store/agentStore";
import { Sidebar } from "./Sidebar";
import { ChatPanel } from "../chat/ChatPanel";
import { SettingsModal } from "../settings/SettingsModal";
import { WelcomeScreen } from "../chat/WelcomeScreen";
import { Menu } from "lucide-react";

export function MainLayout() {
  const { sidebarOpen, setSidebarOpen, settingsOpen, activeSessionId } = useAgentStore();

  return (
    <div className="flex h-screen bg-surface-950 text-white overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`
          flex-shrink-0 transition-all duration-300 ease-in-out
          ${sidebarOpen ? "w-64" : "w-0"} overflow-hidden
          border-r border-surface-800
        `}
      >
        <div className="w-64 h-full">
          <Sidebar />
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center gap-3 px-4 py-3 border-b border-surface-800 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="btn-ghost p-2"
            aria-label="Toggle sidebar"
          >
            <Menu size={18} />
          </button>
          <TopBarTitle />
        </header>

        {/* Chat area */}
        <div className="flex-1 overflow-hidden">
          {activeSessionId ? <ChatPanel /> : <WelcomeScreen />}
        </div>
      </main>

      {/* Settings modal */}
      {settingsOpen && <SettingsModal />}
    </div>
  );
}

function TopBarTitle() {
  const { getActiveSession, activeMode } = useAgentStore();
  const session = getActiveSession();

  return (
    <div className="flex-1 min-w-0">
      <h1 className="text-sm font-semibold truncate text-white">
        {session?.title || "Ultra Agent"}
      </h1>
      <p className="text-xs text-zinc-500">{session?.mode ?? activeMode}</p>
    </div>
  );
}
