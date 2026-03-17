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

Mission Control reads data written by **OpenClaw** — the multi-agent orchestration layer.

The following directory structure must exist on the machine running Mission Control:

```
~/.openclaw/
├── agents/
│   ├── main/                ← coordinator agent (config dirs + session logs)
│   ├── neo/                 ← additional agent config dirs (optional)
│   └── sage/
│
├── workspace/               ← main agent workspace
│   ├── TEAM.md              ← ⭐ required — drives org chart and agent metadata
│   └── TASKS.md             ← optional — populates the task board
│
├── workspace-neo/           ← per-agent workspaces
│   └── IDENTITY.md
└── workspace-sage/
    └── IDENTITY.md
```

> 💡 Mission Control also discovers agents from `workspace-*` directories even if there is no
> matching `agents/` entry — so you can add an agent just by creating a workspace folder.

---

### 4 · TEAM.md Format

`~/.openclaw/workspace/TEAM.md` is the single source of truth for agent roles and org structure.

It must contain an **Active Agents** section in this exact format:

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
- Agent sections start with `### Name Emoji — Formal Title`
- `**Model:**` and `**Role:**` are parsed from each section
- Trailing parentheticals like `(cost-efficient)` are stripped automatically
- Planned roles are read from the `## Planned Agents` section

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
  agents/{dir}/sessions/*.jsonl   ─── last JSON line timestamp ──► active / idle status
  workspace/TEAM.md               ─── roles, models, duties ──────► org chart + roster
  workspace/TASKS.md              ─── task entries ───────────────► task board
  workspace-*/IDENTITY.md         ─── name, emoji ────────────────► agent identity
         │
         ▼  (every 2 seconds)
  GET /api/data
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
│       ├── data/route.ts            # GET /api/data
│       ├── config/route.ts          # GET /api/config
│       └── agent/[id]/
│           ├── file/route.ts        # GET & PUT /api/agent/:id/file?path=...
│           └── files/route.ts       # GET /api/agent/:id/files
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

## 🪪 License

MIT — use freely, attribution appreciated.

---

*Built for Joseph's Legato multi-agent system.*
