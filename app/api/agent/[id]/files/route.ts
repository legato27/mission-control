import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { findAgentById } from '@/lib/agent-registry';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const agent  = findAgentById(id);

  if (!agent) {
    return NextResponse.json({ error: 'Unknown agent' }, { status: 404 });
  }

  const wsDir = agent.workspacePath;

  // ── Workspace files ──────────────────────────────────────────────────────
  const WS_FILES = [
    'IDENTITY.md', 'SOUL.md', 'USER.md', 'TEAM.md',
    'TOOLS.md', 'AGENTS.md', 'HEARTBEAT.md', 'TASKS.md',
    'GOVERNANCE.md', 'BOOTSTRAP.md',
  ];
  const workspace = WS_FILES.map(name => ({
    name,
    path: name,
    exists: fs.existsSync(path.join(wsDir, name)),
  }));

  // ── Memory files (newest first) ──────────────────────────────────────────
  const memDir = path.join(wsDir, 'memory');
  let memNames: string[] = [];
  try {
    memNames = fs.readdirSync(memDir).filter(f => f.endsWith('.md')).sort().reverse();
  } catch { /* dir may not exist yet */ }

  const memory: { name: string; path: string; exists: boolean }[] = memNames.map(name => ({
    name,
    path: `memory/${name}`,
    exists: true,
  }));

  const today = new Date().toISOString().slice(0, 10);
  if (!memNames.includes(`${today}.md`)) {
    memory.unshift({ name: `${today}.md`, path: `memory/${today}.md`, exists: false });
  }

  // ── Config files ─────────────────────────────────────────────────────────
  const OPENCLAW_ROOT = path.join(process.env.HOME || '/home/legato', '.openclaw');
  const config = [
    {
      name: 'models.json',
      path: `_agent_/agent/models.json`,
      exists: fs.existsSync(
        path.join(OPENCLAW_ROOT, 'agents', agent.agentDir, 'agent', 'models.json'),
      ),
    },
    {
      name: 'workspace-state.json',
      path: `.openclaw/workspace-state.json`,
      exists: fs.existsSync(path.join(wsDir, '.openclaw', 'workspace-state.json')),
    },
  ];

  return NextResponse.json({ workspace, memory, config });
}
