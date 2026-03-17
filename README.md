# 🏴 Mission Control

> Real-time command dashboard for a multi-agent AI system — built on **OpenClaw** + **Claude**.

Mission Control gives you a live isometric office view of all your AI agents, their status, workspaces, memory files, and org structure. Agents are auto-discovered from the filesystem — no code changes needed when you spin up new ones.

---

## ✨ Features

| Feature | Description |
|---|---|
| **Isometric Office** | Voxel-style canvas with animated agent characters and roaming NPC monsters |
| **Live Agent Status** | Active / idle detection from `.jsonl` session logs (30-minute window) |
| **Auto-Discovery** | New agents appear automatically — scans `~/.openclaw/agents/` and `workspace-*` dirs |
| **Org Chart** | Full chain-of-command overlay with click-to-expand role cards |
| **Workspace Editor** | Click any agent tab → read/write IDENTITY.md, SOUL.md, TEAM.md, memory files |
| **Right Panel HQ** | Team roster, planned roles, and playbook templates |
| **Polled API** | `/api/data` refreshes every 2 s from live filesystem data |

---

## 🧠 OpenClaw Architecture

> Mission Control is a **read-only companion dashboard** that plugs into the OpenClaw multi-agent system. Understanding OpenClaw is essential to understanding what Mission Control monitors.

### What is OpenClaw?

**OpenClaw** is a local-first multi-agent orchestration framework. It runs AI agents (powered by Claude or any LLM) as persistent, autonomous assistants — each with their own identity, memory, workspace, and communication channels.

Agents are not stateless API calls. They maintain persistent memory across sessions, receive messages via Telegram, run scheduled jobs, execute tools, and coordinate with each other.

```
┌─────────────────────────────────────────────────────────┐
│                    OpenClaw System                       │
│                                                         │
│   ┌──────────┐    ┌──────────┐    ┌──────────┐         │
│   │  Agent   │    │  Agent   │    │  Agent   │  ...    │
│   │   Kai    │    │   Neo    │    │  Apex    │         │
│   │ (main)   │    │  (neo)   │    │  (apex)  │         │
│   └────┬─────┘    └────┬─────┘    └────┬─────┘         │
│        │               │               │                │
│        └───────────────┴───────────────┘                │
│                        │                                │
│              ┌─────────▼──────────┐                     │
│              │   Gateway (local)  │  ws://127.0.0.1     │
│              │     port 18789     │     :18789          │
│              └─────────┬──────────┘                     │
│                        │                                │
│         ┌──────────────┼──────────────┐                 │
│         ▼              ▼              ▼                 │
│    ┌─────────┐   ┌──────────┐  ┌──────────┐           │
│    │Telegram │   │  Cron /  │  │  Skills  │           │
│    │ Plugin  │   │Heartbeat │  │  Notion  │           │
│    └─────────┘   └──────────┘  └──────────┘           │
│                                                         │
└────────────────────────┬────────────────────────────────┘
                         │  reads filesystem
                         ▼
              ┌──────────────────────┐
              │   Mission Control    │  ← YOU ARE HERE
              │   localhost:3001     │
              └──────────────────────┘
```

---

### OpenClaw Core Concepts

#### Agents
Each agent is an independent Claude instance with:
- A unique **identity** (name, emoji, role, personality via `SOUL.md`)
- **Persistent memory** — daily logs in `memory/YYYY-MM-DD.md`, curated long-term memory in `MEMORY.md`
- A **workspace directory** (`~/.openclaw/workspace-{id}/`) containing all their files
- **Session logs** (`.jsonl`) — every conversation turn timestamped and stored

#### Agent Workspace Files

Every agent workspace is a structured folder of Markdown files that defines who they are and what they know:

```
~/.openclaw/workspace-{agent}/
├── SOUL.md         ← Identity, personality, values, how the agent operates
├── AGENTS.md       ← Behavioural guidelines (memory, red lines, group chat rules)
├── TEAM.md         ← Org structure — who's on the team, roles, chain of command
├── USER.md         ← Info about the human they serve
├── TOOLS.md        ← Environment-specific notes (SSH hosts, device names, etc.)
├── HEARTBEAT.md    ← Checklist for periodic proactive check-ins
├── IDENTITY.md     ← Name, emoji, creature type (read by Mission Control)
├── MEMORY.md       ← Long-term curated memory (main session only)
└── memory/
    └── YYYY-MM-DD.md  ← Daily session notes and logs
```

#### Sessions
Every conversation with an agent is a **session** — stored as a `.jsonl` file:

```
~/.openclaw/agents/{id}/sessions/{uuid}.jsonl
```

Each line is a JSON object with role (`user`/`assistant`/`tool`), content, and a `timestamp`. Mission Control reads the last line of each file to determine when the agent was last active.

#### Gateway
The **Gateway** is a local WebSocket server (`ws://127.0.0.1:18789`) that acts as the message bus between OpenClaw components. It handles:
- Routing messages between agents
- Delivering scheduled (cron) job results
- Connecting external plugins (Telegram, etc.)

Mission Control currently reads the filesystem directly. Gateway integration (for real-time push instead of polling) is planned.

#### Plugins
OpenClaw extends agents via plugins:
- **Telegram** — each agent gets a dedicated bot token; agents receive DMs and group messages
- More plugins (Discord, Slack, email) can be added to `openclaw.json`

#### Skills
Skills are tool packs that agents load on demand (e.g. Notion, web search, file management). They're configured in `openclaw.json` with credentials stored securely on the local machine — never in agent workspaces.

#### Cron & Heartbeats
Agents can run **scheduled jobs** (exact cron schedules) and **heartbeats** (periodic proactive check-ins):
- Cron jobs run isolated sessions at exact times (e.g. daily brief at 9 AM SGT)
- Heartbeats poll the agent every N minutes with a task checklist
- Results are delivered to configured channels (Telegram, etc.)

#### LLM Providers
OpenClaw supports multiple LLM backends simultaneously:

| Provider | Example Models | Notes |
|---|---|---|
| **Anthropic** | Claude Opus 4, Sonnet 4.5 | Primary, cloud-based |
| **Ollama** | gpt-oss:120b | Local inference |
| **vLLM** | Qwen3-Coder-Next | Local GPU inference (DGX Spark) |

Each agent can be assigned a different model based on their role and cost requirements.

---

### Where Mission Control Plugs In

Mission Control is a **passive observer** — it reads OpenClaw's filesystem output but does not control agents or send messages.

```
OpenClaw writes:                    Mission Control reads:
────────────────                    ──────────────────────
agents/*/sessions/*.jsonl      →    Active/idle status (last timestamp)
workspace/TEAM.md              →    Org chart, roles, models, duties
workspace/TASKS.md             →    Task board
workspace-*/IDENTITY.md        →    Agent name, emoji, creature
workspace-*/SOUL.md            →    (viewable in file editor)
workspace-*/memory/*.md        →    (viewable in file editor)
```

**What Mission Control can do:**
- ✅ Read any file in any agent's workspace
- ✅ Write back to workspace files via the built-in editor (Cmd/Ctrl+S to save)
- ✅ Display live agent status, org structure, session activity
- ❌ Send messages to agents (use Telegram or the OpenClaw CLI for that)
- ❌ Start / stop / restart agents
- ❌ Create new sessions

**Integration point — the filesystem:**
Mission Control's only dependency on OpenClaw is the `~/.openclaw/` directory structure. As long as that path exists with the expected layout, Mission Control works — even if the OpenClaw process itself is stopped.

---

### Full System Layout

```
~/.openclaw/
│
├── openclaw.json          ← Master config: agents, models, plugins, gateway, skills
│
├── agents/
│   ├── main/              ← Coordinator agent (Kai)
│   │   ├── agent/         ← Per-agent model overrides, auth profiles
│   │   └── sessions/      ← *.jsonl conversation logs  ◄─── Mission Control reads these
│   ├── neo/
│   │   └── sessions/
│   └── {agent}/
│       └── sessions/
│
├── workspace/             ← Main agent (Kai) workspace
│   ├── TEAM.md            ◄─── Mission Control: org chart, roles, planned agents
│   ├── TASKS.md           ◄─── Mission Control: task board
│   ├── SOUL.md
│   ├── MEMORY.md
│   └── memory/
│
├── workspace-neo/         ← Neo's workspace
│   ├── IDENTITY.md        ◄─── Mission Control: name + emoji
│   ├── SOUL.md
│   └── memory/
│
├── workspace-{agent}/     ← One folder per agent  ◄─── auto-discovered by Mission Control
│
├── cron/
│   └── jobs.json          ← Scheduled job definitions
│
├── delivery-queue/        ← Outbound message queue (Telegram, etc.)
├── identity/              ← Device identity & auth
├── logs/                  ← System-level audit logs
└── telegram/              ← Telegram plugin state
```

---

## ⚙️ Prerequisites

> ⚠️ **Complete every item below before installing.**

---

### 1 · Operating System

| | OS | Notes |
|---|---|---|
| ✅ | Linux (Ubuntu 22.04+) | Fully supported, systemd service included |
| ✅ | macOS 13+ | Runs manually; systemd service not available |
| ❌ | Windows | Not supported (filesystem paths are POSIX) |

---

### 2 · Node.js 20 or later

```bash
# Check your current version
node --version    # must print v20.x.x or higher
```

**Install via nvm (recommended):**

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc          # or ~/.zshrc on macOS
nvm install 20
nvm use 20
node --version            # confirm v20+
```

---

### 3 · OpenClaw Agent System

Mission Control reads data written by **OpenClaw**. The following directory structure must exist on the same machine:

```
~/.openclaw/
├── agents/
│   └── main/                ← at minimum, the coordinator agent must exist
│       └── sessions/        ← session .jsonl files written here by OpenClaw
│
├── workspace/
│   ├── TEAM.md              ← ⭐ required — drives org chart and all agent metadata
│   └── TASKS.md             ← optional — populates the task board
│
└── workspace-{agent}/       ← one per additional agent (auto-discovered)
    └── IDENTITY.md          ← optional but recommended
```

> 💡 Mission Control discovers agents from **both** `agents/` subdirectories and `workspace-*` folders.
> Adding a new `workspace-myagent/` directory is enough for the agent to appear in the dashboard.

---

### 4 · TEAM.md Format

`~/.openclaw/workspace/TEAM.md` is the single source of truth for agent roles and org structure.

Required section format:

```markdown
## Active Agents

### Kai ⚡ — Chief of Staff
- **Model:** Claude Opus 4
- **Role:** Coordination, delegation, oversight, reporting

### Neo 🧠 — CTO (Chief of Technology)
- **Model:** Claude Sonnet 4.5
- **Role:** Software dev, architecture, deployment, AI/ML

## Planned Agents (Not Yet Deployed)
- **CFO** — Finance, investment, quant trading, algo trading
- **CMO** — Marketing, communications
```

**Parser rules:**
- Agent sections must start with `### Name Emoji — Formal Title`
- `**Model:**` and `**Role:**` are parsed from each section
- Trailing parentheticals like `(cost-efficient for dev work)` are stripped automatically
- The first agent listed becomes the **coordinator** (top of org chart, reports directly to CEO)
- Planned roles populate the "not yet deployed" section of the org chart

---

### 5 · Git

```bash
git --version    # any 2.x is fine
```

---

## 🚀 Installation — Step by Step

### Step 1 — Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/mission-control.git
cd mission-control
```

---

### Step 2 — Install dependencies

```bash
npm install
```

> Downloads all packages (Next.js, Zustand, Tailwind CSS, TypeScript, etc.).
> Requires internet access. Takes 1–3 minutes on first run.

---

### Step 3 — Build for production

```bash
npm run build
```

> Compiles TypeScript, bundles the frontend, outputs to `.next/`.
> **You must re-run this after any source file changes.**

---

### Step 4 — Start the server

```bash
npm start
```

Open **[http://localhost:3001](http://localhost:3001)** in your browser.

The dashboard polls `/api/data` every 2 seconds — agent status updates appear automatically.

---

## 🔁 Auto-Start on Boot (systemd — Linux only)

Keep Mission Control running in the background and auto-restart on crash or reboot.

### Quick install

```bash
chmod +x install-service.sh
sudo ./install-service.sh
```

### Manual install

```bash
# 1. Edit the service file if your username or install path differs
nano mission-control.service
#    Change:  User=legato
#    Change:  WorkingDirectory=/home/legato/mission-control

# 2. Install the service file
sudo cp mission-control.service /etc/systemd/system/
sudo systemctl daemon-reload

# 3. Enable (auto-start on every boot)
sudo systemctl enable mission-control

# 4. Start now
sudo systemctl start mission-control

# 5. Verify it's running
sudo systemctl status mission-control
```

### Service management

```bash
sudo systemctl stop mission-control        # Stop
sudo systemctl restart mission-control     # Restart (e.g. after a rebuild)
sudo journalctl -u mission-control -f      # Follow live logs
sudo systemctl disable mission-control     # Remove from boot sequence
```

---

## 💻 Development Mode

For live-reload during development:

```bash
npm run dev
```

> Hot-reload applies to React components.
> Changes to API routes (`app/api/`) require a server restart.
> Dev server also runs on **port 3001**.

---

## 🧩 Adding a New Agent

No code changes required. Three steps:

**1 — Create a workspace directory:**
```bash
mkdir -p ~/.openclaw/workspace-myagent
```

**2 — Add the agent entry to TEAM.md:**
```markdown
### MyAgent 🚀 — Chief Operations Officer
- **Model:** Claude Sonnet 4.5
- **Role:** Operations, admin, logistics, scheduling
```

**3 — Optionally create IDENTITY.md:**
```bash
cat > ~/.openclaw/workspace-myagent/IDENTITY.md << 'EOF'
- **Name:** MyAgent
- **Emoji:** 🚀
- **Creature:** Agent
EOF
```

> The dashboard refreshes within **30 seconds** — no restart required.

---

## 🔌 How Data Flows

```
~/.openclaw/
  agents/{id}/sessions/*.jsonl   ─── last JSON line timestamp ──► active / idle status
  workspace/TEAM.md              ─── roles, models, duties ──────► org chart + roster
  workspace/TASKS.md             ─── task entries ───────────────► task board
  workspace-*/IDENTITY.md        ─── name, emoji ────────────────► agent identity
         │
         ▼  (every 2 seconds)
  GET /api/data       ← Next.js API route (server-side file reads)
         │
         ▼
  Zustand store  { agents, tasks, sessions, plannedRoles }
         │
         ├── HQOffice.tsx      ← isometric office canvas
         ├── OrgChart.tsx      ← chain-of-command overlay
         ├── AgentPanel.tsx    ← workspace file editor
         └── RightPanel.tsx    ← HQ sidebar
```

---

## 📁 Project Structure

```
mission-control/
│
├── app/
│   ├── page.tsx                     # Root — TopBar, LeftNav, BottomBar, panel wiring
│   ├── globals.css                  # Dark theme base styles + scrollbar styles
│   ├── layout.tsx                   # Next.js app layout
│   └── api/
│       ├── data/route.ts            # GET /api/data — main data endpoint
│       ├── config/route.ts          # GET /api/config
│       └── agent/[id]/
│           ├── file/route.ts        # GET & PUT /api/agent/:id/file?path=...
│           └── files/route.ts       # GET /api/agent/:id/files — file tree
│
├── components/
│   ├── HQOffice.tsx                 # Isometric canvas + RAF animation loop
│   ├── OrgChart.tsx                 # Chain-of-command full-page overlay
│   ├── AgentPanel.tsx               # Workspace / memory / config file editor
│   ├── RightPanel.tsx               # HQ sidebar (team, inbox, playbooks)
│   ├── AgentRoster.tsx              # Agent list component
│   ├── ActivityFeed.tsx             # Live activity log
│   ├── SessionMonitor.tsx           # Session statistics
│   └── TaskBoard.tsx                # Task list view
│
├── lib/
│   ├── agent-registry.ts            # Auto-discovery + TEAM.md parser (30 s TTL cache)
│   ├── data-loader.ts               # Session log reader + status detection
│   ├── store.ts                     # Zustand state store
│   └── types.ts                     # Shared TypeScript interfaces
│
├── mission-control.service          # systemd unit file
├── install-service.sh               # One-command service installer
├── next.config.ts                   # Next.js config (standalone output mode)
└── package.json
```

---

## 🔐 Security Notes

| Concern | How it's handled |
|---|---|
| **Path traversal** | File API paths are resolved with `path.resolve()` and validated to stay within the agent workspace |
| **No authentication** | The dashboard has no login — keep port 3001 on a private/LAN network only |
| **Remote access** | Use Tailscale, an SSH tunnel, or nginx + basic auth if you need access outside LAN |
| **OpenClaw secrets** | `openclaw.json` (bot tokens, API keys, gateway auth) lives outside this repo and is never read by Mission Control |

---

## 📦 Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | [Next.js](https://nextjs.org/) | 16.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | 4.x |
| State | [Zustand](https://github.com/pmndrs/zustand) | 5.x |
| Canvas | HTML5 Canvas (custom isometric renderer) | — |
| Runtime | Node.js | 20+ |
| Process manager | systemd | Linux only |

---

## 🗺️ Roadmap

- [ ] **Gateway WebSocket** — switch from polling to real-time push via OpenClaw Gateway (`ws://127.0.0.1:18789`)
- [ ] **Agent-to-agent comms** — visualise message passing between agents as animated lines on the canvas
- [ ] **Cron job viewer** — see scheduled jobs and their next run times
- [ ] **Delivery queue monitor** — track outbound message status
- [ ] **Session replay** — browse and read full session transcripts in the dashboard
- [ ] **Alert system** — surface blocked tasks or long-idle agents

---

## 🪪 License

MIT — use freely, attribution appreciated.

---

*Built for Joseph's Legato multi-agent system.*
