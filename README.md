# 🤖 Ultra Agent

A production-grade, full-stack AI agent platform with **28 specialized modes**, multi-provider LLM support, real-time streaming, and a polished dark-mode UI.

---

## ✨ Features

### 28 Agent Modes (Full Switch-Case Routing)
| Category | Modes |
|----------|-------|
| **General** | Chat |
| **Research** | Research, Deep Research, Web Scrape |
| **Code** | Code Generation, Debug, Code Review, Refactor, Test Generation |
| **Web Dev** | Full-Stack App, UI Components, API Design |
| **Backend** | Database Design, Backend Dev, DevOps |
| **Data** | Data Analysis, Math Solver, Science |
| **Writing** | Writing, Summarize, Translate |
| **Files** | PDF Analysis, Image Analysis, File Conversion |
| **Agents** | Task Planning, Task Execution, Agent Chain, Autonomous Agent |

### AI Providers
- **Anthropic** — Claude Opus / Sonnet / Haiku
- **OpenAI** — GPT-4o, GPT-4 Turbo, o1
- **Google Gemini** — Gemini 1.5 Pro / Flash
- **Groq** — Llama 3.1, Mixtral (ultra-fast inference)
- **Mistral** — Mistral Large / Medium / Small
- **Cohere** — Command R+

### Key Capabilities
- 🌊 **Real-time SSE streaming** for supported modes
- 🔌 **Socket.IO** for persistent live connections
- 🔍 **Web search** (Serper → Brave → Tavily → DuckDuckGo fallback)
- 📂 **File uploads** — PDF, images, CSV, DOCX, XLSX
- 👁️ **Vision AI** — image analysis via Claude/GPT-4o
- 💾 **SQLite persistence** — sessions, tasks, artifacts, logs
- 🔗 **Agent chaining** — decompose complex tasks, run specialized sub-agents
- 🤖 **Autonomous mode** — iterative self-directed execution
- 📦 **Artifact extraction** — automatically pulls code blocks, offers download
- ⚡ **Code execution** — via Judge0 API (30+ languages)

---

## 🚀 Quick Start

### 1. Clone & install
```bash
git clone <repo>
cd ultra-agent
npm install           # root
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment
```bash
cp .env .env.local
# Edit .env.local and fill in your API keys
```

Minimum required (pick at least one LLM provider):
```env
ANTHROPIC_API_KEY="sk-ant-..."
# or
OPENAI_API_KEY="sk-..."
```

Optional but recommended:
```env
SERPER_API_KEY="..."        # Web search (google.serper.dev)
TAVILY_API_KEY="..."        # Alternative search
JUDGE0_API_KEY="..."        # Code execution
```

### 3. Run
```bash
# Development (both frontend + backend)
npm run dev

# Or separately:
cd backend  && npm run dev   # http://localhost:3001
cd frontend && npm run dev   # http://localhost:5173
```

Open **http://localhost:5173**

---

## 🗂️ Project Structure

```
ultra-agent/
├── backend/
│   └── src/
│       ├── index.ts              # Express + Socket.IO server
│       ├── agents/
│       │   ├── Orchestrator.ts   # Main switch-case router (28 modes)
│       │   ├── ResearchAgent.ts  # Web search, deep research, scraping
│       │   ├── CodeAgent.ts      # Generate, debug, review, refactor, test
│       │   ├── WebDevAgent.ts    # Full-stack, UI, API, DB, DevOps
│       │   ├── DataAgent.ts      # Data analysis, math, science
│       │   ├── WritingAgent.ts   # Writing, summarize, translate
│       │   ├── TaskAgent.ts      # Task planning & execution
│       │   └── FileAgent.ts      # PDF, image, file conversion
│       ├── config/
│       │   ├── llm.ts            # Multi-provider LLM abstraction
│       │   └── database.ts       # SQLite setup
│       ├── routes/               # Express routers
│       ├── middleware/
│       ├── utils/
│       └── types/
│
├── frontend/
│   └── src/
│       ├── App.tsx
│       ├── store/agentStore.ts   # Zustand state
│       ├── api/client.ts         # API calls + SSE streaming
│       ├── config/modes.ts       # Mode definitions & metadata
│       └── components/
│           ├── layout/           # MainLayout, Sidebar
│           ├── chat/             # ChatPanel, MessageBubble, Input, ModeSelector
│           └── settings/         # SettingsModal
│
├── .env                          # Environment variables template
└── package.json                  # Monorepo root
```

---

## 🔌 API Reference

### POST /api/agent/run
Run any agent mode:
```json
{
  "mode": "code",
  "prompt": "Write a React hook for debouncing",
  "provider": "anthropic",
  "model": "claude-opus-4-5",
  "temperature": 0.2,
  "maxTokens": 8192,
  "messages": [],
  "sessionId": "optional-session-id"
}
```

### POST /api/agent/stream
Same as `/run` but streams via SSE.

### GET /api/agent/modes
Returns all 28 modes with metadata.

### POST /api/chat/sessions
Create a new session.

### POST /api/chat/sessions/:id/messages
Send a message to a session.

### POST /api/research/search
Direct web search.

### POST /api/code/execute
Execute code via Judge0.

### POST /api/files/upload
Upload files (PDF, images, etc).

---

## 🛠️ Adding a New Mode

1. Add to `AgentMode` union type in `backend/src/types/index.ts`
2. Add a `case` in `Orchestrator.ts`
3. Implement the handler (in an existing agent or new one)
4. Add mode definition in `frontend/src/config/modes.ts`

---

## 🔑 API Keys Reference

| Key | Service | Where to get |
|-----|---------|--------------|
| `ANTHROPIC_API_KEY` | Claude models | console.anthropic.com |
| `OPENAI_API_KEY` | GPT models | platform.openai.com |
| `GEMINI_API_KEY` | Gemini models | aistudio.google.com |
| `GROQ_API_KEY` | Llama/Mixtral (fast) | console.groq.com |
| `SERPER_API_KEY` | Google Search API | serper.dev |
| `BRAVE_SEARCH_API_KEY` | Brave Search | brave.com/search/api |
| `TAVILY_API_KEY` | Tavily Search | tavily.com |
| `JUDGE0_API_KEY` | Code execution | rapidapi.com/judge0 |
| `FIRECRAWL_API_KEY` | Web scraping | firecrawl.dev |

---

## 📦 Tech Stack

**Backend:** Node.js, TypeScript, Express, Socket.IO, better-sqlite3, Anthropic SDK, OpenAI SDK, Winston

**Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Zustand, React Markdown, Rehype Highlight, Framer Motion

---

## License
MIT
