// Data loader: read session logs, TEAM.md, TASKS.md
import fs from 'fs';
import path from 'path';
import type { Agent, Task, Session, Message } from './types';
import { discoverAgents } from './agent-registry';

const OPENCLAW_ROOT = path.join(process.env.HOME || '/home/legato', '.openclaw');

// Position agents at desk positions (for isometric view)
function getAgentPosition(index: number): [number, number, number] {
  const positions: [number, number, number][] = [
    [5, 0, 0],
    [2.5, 0, 4.33],
    [-2.5, 0, 4.33],
  ];
  return positions[index] || [0, 0, 0];
}

// Auto-discover agents from filesystem, enrich with session activity
export function loadAgents(): Agent[] {
  const agentDefs = discoverAgents();
  const sessions  = loadSessions();
  const now       = Date.now();
  const ACTIVE_THRESHOLD = 30 * 60 * 1000; // 30 minutes

  return agentDefs.map((def, index) => {
    const agentSessions = sessions.filter(s => s.agent === def.agentDir);
    const mostRecent    = agentSessions.reduce((latest, s) => {
      const t = new Date(s.lastActivity).getTime();
      return t > latest ? t : latest;
    }, 0);

    return {
      id:         def.id,
      name:       def.name,
      emoji:      def.emoji,
      role:       def.role,
      model:      def.model,
      duties:     def.duties,
      status:     (now - mostRecent) < ACTIVE_THRESHOLD ? 'active' : 'idle',
      lastActive: mostRecent > 0 ? new Date(mostRecent).toISOString() : undefined,
      position:   getAgentPosition(index),
    };
  });
}

// Parse TASKS.md
export function loadTasks(): Task[] {
  const tasksPath = path.join(OPENCLAW_ROOT, 'workspace', 'TASKS.md');

  if (!fs.existsSync(tasksPath)) {
    return [];
  }

  try {
    const content = fs.readFileSync(tasksPath, 'utf-8');
    const tasks: Task[] = [];

    // Parse task entries with more flexible pattern
    const lines = content.split('\n');
    let taskId = 0;
    let currentSection = '';

    for (const line of lines) {
      // Detect section headers
      if (line.startsWith('## ')) {
        currentSection = line;
        continue;
      }

      // Match task items
      const taskMatch = line.match(/^-\s+\[([ x])\]\s+\*?\*?(.+?)\*?\*?\s*(?:—\s*(.+?))?(?:\((.+?)\))?$/);
      if (taskMatch) {
        const [, checked, title, description, assignee] = taskMatch;
        // Skip completed section
        if (currentSection.includes('Done') || currentSection.includes('✅')) continue;

        tasks.push({
          id: `task-${taskId++}`,
          title: title.replace(/\*\*/g, '').trim(),
          assignee: assignee?.trim() || description?.trim() || 'unassigned',
          status: checked === 'x' ? 'completed' : currentSection.includes('In Progress') ? 'in-progress' : 'planned',
          createdAt: new Date(),
        });
      }
    }

    return tasks;
  } catch (error) {
    console.error('Error loading TASKS.md:', error);
    return [];
  }
}

/** Read the last JSON line in a .jsonl file and extract its timestamp field. */
function getLastLineTimestamp(filePath: string): Date | null {
  try {
    const fd = fs.openSync(filePath, 'r');
    const stats = fs.fstatSync(fd);
    const size = stats.size;
    if (size === 0) { fs.closeSync(fd); return null; }

    const chunkSize = Math.min(4096, size);
    const buf = Buffer.alloc(chunkSize);
    fs.readSync(fd, buf, 0, chunkSize, size - chunkSize);
    fs.closeSync(fd);

    const lines = buf.toString('utf-8').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i].trim();
      if (!line) continue;
      try {
        const obj = JSON.parse(line);
        if (obj.timestamp) return new Date(obj.timestamp);
      } catch { /* skip invalid JSON */ }
    }
    return null;
  } catch {
    return null;
  }
}

// Scan session logs
export function loadSessions(): Session[] {
  const agentsDir = path.join(OPENCLAW_ROOT, 'agents');

  if (!fs.existsSync(agentsDir)) {
    return [];
  }

  const sessions: Session[] = [];

  try {
    const agentDirs = fs.readdirSync(agentsDir);

    for (const agentDir of agentDirs) {
      const sessionsPath = path.join(agentsDir, agentDir, 'sessions');
      if (!fs.existsSync(sessionsPath)) continue;

      const sessionFiles = fs.readdirSync(sessionsPath)
        .filter(f => f.endsWith('.jsonl'));

      for (const sessionFile of sessionFiles) {
        const filePath = path.join(sessionsPath, sessionFile);
        try {
          const stats = fs.statSync(filePath);
          const size = stats.size;
          // Quick line count estimate without reading full file
          const lineCount = size > 0 ? Math.max(1, Math.floor(size / 500)) : 0;

          // Determine channel from filename or content
          let channel = 'unknown';
          let displayName = sessionFile.replace('.jsonl', '').slice(0, 8);

          const lastActivity = getLastLineTimestamp(filePath) ?? stats.mtime;

          sessions.push({
            id: sessionFile.replace('.jsonl', ''),
            agent: agentDir,
            channel,
            displayName,
            messageCount: lineCount,
            lastActivity,
          });
        } catch {
          // Skip unreadable files
        }
      }
    }

    return sessions;
  } catch (error) {
    console.error('Error loading sessions:', error);
    return [];
  }
}
