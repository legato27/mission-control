/**
 * Agent Registry — auto-discovers agents from ~/.openclaw/agents/ and enriches
 * them with data from IDENTITY.md and TEAM.md. Used by both the data-loader and
 * the API routes so there's a single source of truth for the agent→workspace mapping.
 */
import fs from 'fs';
import path from 'path';

const OPENCLAW_ROOT = path.join(process.env.HOME || '/home/legato', '.openclaw');

export interface AgentConfig {
  id: string;            // e.g. 'kai', 'neo', 'sage'
  name: string;          // e.g. 'Kai', 'Neo', 'Sage'
  emoji: string;         // e.g. '⚡', '🧠', '🔮'
  role: string;          // formal title, e.g. 'Chief of Staff'
  model?: string;        // LLM model name
  duties?: string[];     // role bullet points
  agentDir: string;      // openclaw agent dir name, e.g. 'main', 'neo'
  workspacePath: string; // absolute path to workspace
}

export interface PlannedRole {
  emoji: string;
  title: string;
  desc: string;
}

// ~/.openclaw/workspace for 'main', ~/...workspace-{dir} for everyone else
function resolveWorkspace(agentDir: string): string {
  return path.join(
    OPENCLAW_ROOT,
    agentDir === 'main' ? 'workspace' : `workspace-${agentDir}`,
  );
}

// Parse "- **Key:** value" from markdown. Returns null for empty/template values.
function mdField(content: string, key: string): string | null {
  const m = content.match(new RegExp(`\\*\\*${key}:\\*\\*\\s*([^\\n]+)`));
  if (!m) return null;
  const val = m[1].trim();
  if (!val || val.startsWith('_') || /tbd|pick|fill/i.test(val)) return null;
  return val;
}

// ── Parse TEAM.md ─────────────────────────────────────────────────────────────

interface TeamEntry {
  title: string;
  emoji?: string;
  model?: string;
  duties?: string[];
}

function parseTeamMd(wsPath: string): Map<string, TeamEntry> {
  const map = new Map<string, TeamEntry>();
  const teamPath = path.join(wsPath, 'TEAM.md');
  if (!fs.existsSync(teamPath)) return map;

  try {
    const content = fs.readFileSync(teamPath, 'utf-8');
    // Split on "### " headings (each agent section)
    for (const section of content.split(/^### /m).slice(1)) {
      const header = section.split('\n')[0] ?? '';
      // "Kai ⚡ — Chief of Staff" or "Neo 🧠 — CTO (Chief of Technology)"
      const hm = header.match(/^(\S+)\s+(\S+)\s+—\s+(.+)/);
      if (!hm) continue;

      const name  = hm[1].trim().toLowerCase();
      const emoji = hm[2]?.trim();  // e.g. "🧠"
      // Strip parenthetical subtitles like "(cost-efficient for dev work)"
      const title = hm[3].replace(/\s*\([^)]*\)$/, '').trim();

      const modelRaw = section.match(/\*\*Model:\*\*\s*([^\n]+)/)?.[1]?.trim();
      // Strip trailing parentheticals from model too
      const model = modelRaw?.replace(/\s*\([^)]*\)$/, '').trim();

      const roleRaw = section.match(/\*\*Role:\*\*\s*([^\n]+)/)?.[1]?.trim();
      const duties  = roleRaw
        ? roleRaw.split(',').map(s => s.trim()).filter(Boolean)
        : undefined;

      map.set(name, { title, emoji, model, duties });
    }
  } catch { /* unreadable */ }

  return map;
}

function parsePlannedRoles(wsPath: string): PlannedRole[] {
  const teamPath = path.join(wsPath, 'TEAM.md');
  if (!fs.existsSync(teamPath)) return [];

  const EMOJI: Record<string, string> = {
    CFO: '💰', CMO: '📣', COO: '⚙️', Philosopher: '🧘',
    CTO: '🧠', CPO: '📦', CIO: '🖥️', CLO: '⚖️',
  };

  try {
    const content  = fs.readFileSync(teamPath, 'utf-8');
    const section  = content.split(/^## Planned/m)[1];
    if (!section) return [];

    const roles: PlannedRole[] = [];
    for (const line of section.split('\n')) {
      const m = line.match(/^-\s+\*\*([^*]+)\*\*\s+—\s+(.+)/);
      if (!m) continue;
      const title = m[1].replace(/\s*\([^)]*\)$/, '').trim();
      const desc  = m[2].trim();
      const emoji = EMOJI[title.split(/[\s(]/)[0]] ?? '🤖';
      roles.push({ emoji, title, desc });
    }
    return roles;
  } catch {
    return [];
  }
}

// ── Discovery with TTL cache ──────────────────────────────────────────────────

const CACHE_TTL = 30_000; // 30 s — fast enough to pick up new agents quickly
let _agentCache: { data: AgentConfig[]; at: number } | null = null;
let _plannedCache: { data: PlannedRole[]; at: number } | null = null;

// Collect all agent dir names from both ~/.openclaw/agents/ and workspace-* dirs
function collectAgentDirs(): string[] {
  const seen = new Set<string>();
  const dirs: string[] = [];

  // Primary: ~/.openclaw/agents/{dir}
  const agentsDir = path.join(OPENCLAW_ROOT, 'agents');
  if (fs.existsSync(agentsDir)) {
    for (const d of fs.readdirSync(agentsDir)) {
      try {
        if (fs.statSync(path.join(agentsDir, d)).isDirectory()) {
          seen.add(d);
          dirs.push(d);
        }
      } catch { /* skip */ }
    }
  }

  // Secondary: ~/.openclaw/workspace-{dir} → treat as agent dir "{dir}"
  try {
    for (const entry of fs.readdirSync(OPENCLAW_ROOT)) {
      if (!entry.startsWith('workspace-')) continue;
      const agentDir = entry.slice('workspace-'.length);
      if (!agentDir || seen.has(agentDir)) continue;
      const wsPath = path.join(OPENCLAW_ROOT, entry);
      try {
        if (fs.statSync(wsPath).isDirectory()) {
          seen.add(agentDir);
          dirs.push(agentDir);
        }
      } catch { /* skip */ }
    }
  } catch { /* skip */ }

  return dirs;
}

function doDiscover(): AgentConfig[] {
  // Enrich from the main workspace's TEAM.md
  const mainWs   = resolveWorkspace('main');
  const teamMeta = parseTeamMd(mainWs);

  const agentDirs = collectAgentDirs();
  if (agentDirs.length === 0) return [];

  const configs: AgentConfig[] = [];

  for (const agentDir of agentDirs) {
    try {
      const wsPath = resolveWorkspace(agentDir);

      // Defaults from dir name
      let name  = agentDir === 'main' ? 'Agent' : agentDir.charAt(0).toUpperCase() + agentDir.slice(1);
      let emoji = '🤖';
      let role  = 'Agent';

      // Read IDENTITY.md
      const identityPath = path.join(wsPath, 'IDENTITY.md');
      if (fs.existsSync(identityPath)) {
        const ic = fs.readFileSync(identityPath, 'utf-8');
        name  = mdField(ic, 'Name')     ?? name;
        emoji = mdField(ic, 'Emoji')    ?? emoji;
        role  = mdField(ic, 'Creature') ?? role;
      }

      // Overlay formal title, emoji, model + duties from TEAM.md
      const meta = teamMeta.get(name.toLowerCase());
      if (meta) {
        role  = meta.title ?? role;
        emoji = meta.emoji ?? emoji;
      }

      configs.push({
        id: name.toLowerCase(),
        name,
        emoji,
        role,
        model:  meta?.model,
        duties: meta?.duties,
        agentDir,
        workspacePath: wsPath,
      });
    } catch { /* skip unreadable dirs */ }
  }

  // Main agent always first, rest alphabetically
  configs.sort((a, b) => {
    if (a.agentDir === 'main') return -1;
    if (b.agentDir === 'main') return 1;
    return a.name.localeCompare(b.name);
  });

  return configs;
}

export function discoverAgents(): AgentConfig[] {
  const now = Date.now();
  if (_agentCache && now - _agentCache.at < CACHE_TTL) return _agentCache.data;
  const data = doDiscover();
  _agentCache = { data, at: now };
  return data;
}

export function getPlannedRoles(): PlannedRole[] {
  const now = Date.now();
  if (_plannedCache && now - _plannedCache.at < CACHE_TTL) return _plannedCache.data;
  const data = parsePlannedRoles(resolveWorkspace('main'));
  _plannedCache = { data, at: now };
  return data;
}

export function findAgentById(id: string): AgentConfig | null {
  return discoverAgents().find(a => a.id === id) ?? null;
}
